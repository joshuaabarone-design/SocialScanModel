import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { getAgentConfigFromStorage } from "./supabase";
import { executeAgentSearch } from "./agent";
import { searchRequestSchema, searchResultDataSchema, insertSocialConnectionSchema } from "@shared/schema";
import { extractTextFromFile, extractUrls } from "./fileProcessor";
import { downloadDocxFromStorage, listFilesInBucket, listBuckets, uploadAgentConfig, uploadSourcesCache, getSourcesCache } from "./supabase";
import { extractTextFromDocx, cleanDocumentText } from "./documentProcessor";
import { buildAgentDefinitionFromDocument } from "./agentBuilder";
import { fetchMultipleSources, SourcesCache } from "./sourceFetcher";
import { fetchSocialMediaProfile, formatProfileDataForAgent } from "./socialMediaFetcher";
import { ensureValidToken } from "./tokenRefresh";
import oauthRouter from "./oauth";
import { z } from "zod";
import { isBRSEnabled, sendProfileToBRSWithRetry } from "./socialscan/bridgeToBRS";
import type { BRSProfile } from "./socialscan/bridgeToBRS";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get agent configuration from Supabase storage
  app.get("/api/agent/config", async (req, res) => {
    try {
      const config = await getAgentConfigFromStorage();
      
      if (!config) {
        return res.status(404).json({ 
          error: "Agent configuration not found. Either Supabase credentials are missing or 'agent-config.json' is not uploaded to your 'agent-configs' bucket." 
        });
      }

      try {
        const parsedConfig = JSON.parse(config);
        res.json(parsedConfig);
      } catch (parseError) {
        console.error("Error parsing agent config:", parseError);
        return res.status(500).json({ error: "Invalid JSON in agent configuration file" });
      }
    } catch (error) {
      console.error("Error fetching agent config:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch agent configuration";
      res.status(400).json({ error: errorMessage });
    }
  });

  // Execute agent search with optional file upload
  app.post("/api/agent/search", upload.single('file'), async (req, res) => {
    try {
      // Check OpenAI configuration
      if (!process.env.OPENAI_API_KEY) {
        return res.status(400).json({ 
          error: "OpenAI API key not configured. Please set OPENAI_API_KEY in environment variables." 
        });
      }

      let requestData = {
        targetType: req.body.targetType,
        targetName: req.body.targetName,
        additionalInfo: req.body.additionalInfo,
        fileContent: undefined as string | undefined,
        fileName: undefined as string | undefined,
        extractedUrls: undefined as string[] | undefined,
        socialConnectionId: req.body.socialConnectionId,
      };

      if (req.file) {
        const fileContent = extractTextFromFile(req.file.buffer, req.file.originalname);
        
        const maxFileSize = 100000;
        if (fileContent.length > maxFileSize) {
          return res.status(400).json({
            error: `File content too large. Maximum ${maxFileSize} characters allowed, got ${fileContent.length} characters.`
          });
        }
        
        const urls = extractUrls(fileContent);
        
        if (urls.length > 0) {
          console.log(`Found ${urls.length} URL(s) in uploaded file as source citations`);
        }

        requestData.fileContent = fileContent;
        requestData.fileName = req.file.originalname;
        requestData.extractedUrls = urls;
      }

      // Fetch social media profile data if connection ID provided
      if (req.body.socialConnectionId) {
        try {
          let connection = await storage.getSocialConnection(req.body.socialConnectionId);
          
          if (!connection) {
            return res.status(404).json({ error: "Social media connection not found" });
          }

          // Ensure token is valid (refresh if needed)
          try {
            connection = await ensureValidToken(connection);
          } catch (refreshError) {
            console.error("Failed to refresh token:", refreshError);
            return res.status(401).json({ 
              error: "Your social media access token has expired and could not be refreshed. Please reconnect your account in the Connections page." 
            });
          }

          console.log(`📱 Fetching ${connection.platform} profile data...`);
          const profileData = await fetchSocialMediaProfile(connection);
          const formattedData = formatProfileDataForAgent(profileData, connection.platform);
          
          requestData.additionalInfo = requestData.additionalInfo 
            ? `${requestData.additionalInfo}\n\n${formattedData}`
            : formattedData;
          
          console.log(`✅ Successfully fetched ${connection.platform} profile data`);
        } catch (error) {
          if (error instanceof Error && error.message === 'EXPIRED_TOKEN') {
            return res.status(401).json({ 
              error: "Your social media access token has expired. Please reconnect your account in the Connections page." 
            });
          }
          if (error instanceof Error && error.message === 'RATE_LIMIT') {
            return res.status(429).json({ 
              error: "Social media API rate limit exceeded. Please try again later." 
            });
          }
          console.error("Error fetching social media profile:", error);
          return res.status(500).json({ 
            error: `Failed to fetch social media profile: ${error instanceof Error ? error.message : 'Unknown error'}` 
          });
        }
      }

      // Validate request body
      const validatedData = searchRequestSchema.parse(requestData);

      // Get agent configuration from Supabase (with fallback)
      console.log("🔍 Loading active agent configuration from Supabase...");
      const configText = await getAgentConfigFromStorage();
      
      let agentInstructions: string;
      
      if (!configText) {
        console.warn("⚠️  Agent configuration not found in Supabase, using fallback instructions");
        agentInstructions = "You are an expert psychological analyst specializing in behavioral profiling and personality assessment. Your task is to analyze individuals or organizations based on the information provided and generate comprehensive psychological profiles.\n\nWhen analyzing targets:\n- Consider personality traits, behavioral patterns, values, and motivations\n- Identify hobbies, interests, and lifestyle preferences\n- Assess demographic characteristics and professional tendencies\n- Base your analysis on both explicit information and implicit patterns\n- Provide specific, actionable insights rather than generic statements\n- Use evidence-based psychological frameworks when appropriate\n\nYour analysis should be thorough, nuanced, and grounded in the available data while acknowledging limitations.";
      } else {
        try {
          const config = JSON.parse(configText);
          console.log(`✅ Loaded active agent: "${config.name || 'Unnamed Agent'}"`);
          agentInstructions = config.systemPrompt || config.instructions || config.prompt || "You are a helpful AI agent that analyzes social media presence.";
        } catch (parseError) {
          console.error("Error parsing agent config, using fallback:", parseError);
          agentInstructions = "You are an expert psychological analyst specializing in behavioral profiling and personality assessment.";
        }
      }

      // Execute the agent search
      const searchResults = await executeAgentSearch(validatedData, agentInstructions);

      // Validate GPT response against schema
      try {
        searchResultDataSchema.parse(searchResults);
      } catch (validationError) {
        console.error("GPT response validation failed:", validationError);
        return res.status(500).json({ 
          error: "Invalid response format from AI agent",
          details: validationError instanceof z.ZodError ? validationError.errors : undefined
        });
      }

      // Store the results
      const storedResult = await storage.createSearchResult({
        targetType: validatedData.targetType,
        targetName: validatedData.targetName,
        results: searchResults,
      });

      // Send profile to BRS asynchronously (don't block response)
      if (isBRSEnabled) {
        const brsProfile: BRSProfile = {
          targetType: validatedData.targetType,
          targetName: validatedData.targetName,
          results: searchResults,
          timestamp: storedResult.createdAt.toISOString(),
          requestMetadata: {
            searchId: storedResult.id,
            additionalInfo: validatedData.additionalInfo,
            socialConnectionUsed: !!validatedData.socialConnectionId,
          },
        };

        // Fire and forget with error handling
        sendProfileToBRSWithRetry(brsProfile, 3)
          .then(async (result) => {
            if (result.success && result.response) {
              await storage.updateSearchResultBRS(storedResult.id, {
                brsStatus: result.response.status || 'success',
                brsTone: result.response.tone_prompt || null,
                brsError: null,
                brsSentAt: new Date(),
              });
            } else if (result.error) {
              await storage.updateSearchResultBRS(storedResult.id, {
                brsStatus: 'failed',
                brsTone: null,
                brsError: result.error,
                brsSentAt: new Date(),
              });
            }
          })
          .catch((error) => {
            console.error('Unexpected error in BRS integration:', error);
          });
      }

      res.json({
        id: storedResult.id,
        results: searchResults,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      
      console.error("Error executing agent search:", error);
      res.status(500).json({ error: "Failed to execute agent search" });
    }
  });

  // Get search result by ID
  app.get("/api/search-results/:id", async (req, res) => {
    try {
      const result = await storage.getSearchResult(req.params.id);
      
      if (!result) {
        return res.status(404).json({ error: "Search result not found" });
      }

      res.json(result);
    } catch (error) {
      console.error("Error fetching search result:", error);
      res.status(500).json({ error: "Failed to fetch search result" });
    }
  });

  // Get all search results (history)
  app.get("/api/search-results", async (req, res) => {
    try {
      const results = await storage.getAllSearchResults();
      res.json(results);
    } catch (error) {
      console.error("Error fetching search results:", error);
      res.status(500).json({ error: "Failed to fetch search results" });
    }
  });

  // Check Supabase configuration
  app.get("/api/supabase/status", async (req, res) => {
    try {
      const url = process.env.SUPABASE_URL || '';
      const hasKey = !!process.env.SUPABASE_ANON_KEY;
      
      // Show partial URL for debugging (first 30 chars + last 15 chars)
      const urlPreview = url.length > 45 
        ? `${url.substring(0, 30)}...${url.substring(url.length - 15)}`
        : url;
      
      res.json({
        configured: !!url && hasKey,
        url: urlPreview,
        hasKey: hasKey,
        urlLength: url.length,
        hint: "URL should be like: https://xxxxx.supabase.co"
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to check status" });
    }
  });

  // List all Supabase storage buckets
  app.get("/api/supabase/buckets", async (req, res) => {
    try {
      console.log('=== Attempting to list all buckets ===');
      console.log('Supabase URL configured:', !!process.env.SUPABASE_URL);
      console.log('Supabase Key configured:', !!process.env.SUPABASE_ANON_KEY);
      
      const buckets = await listBuckets();
      
      console.log('Buckets result:', buckets);
      
      if (!buckets) {
        console.log('ERROR: listBuckets returned null');
        return res.status(404).json({ 
          error: "Could not list buckets",
          details: "listBuckets() returned null - check Supabase credentials and permissions"
        });
      }

      console.log(`SUCCESS: Found ${buckets.length} buckets`);
      res.json({ buckets });
    } catch (error) {
      console.error("EXCEPTION in /api/supabase/buckets:", error);
      res.status(500).json({ error: "Failed to list buckets", details: error instanceof Error ? error.message : String(error) });
    }
  });

  // List files in a Supabase storage bucket
  app.get("/api/supabase/buckets/:bucketName/files", async (req, res) => {
    try {
      const { bucketName } = req.params;
      const folder = req.query.folder as string || '';
      
      console.log(`Attempting to list files in bucket: "${bucketName}", folder: "${folder}"`);
      
      const files = await listFilesInBucket(bucketName, folder);
      
      console.log(`Files result:`, files);
      
      if (!files) {
        return res.status(404).json({ error: `Could not list files in bucket "${bucketName}"` });
      }

      res.json({ files });
    } catch (error) {
      console.error("Error listing files:", error);
      res.status(500).json({ error: "Failed to list files", details: error instanceof Error ? error.message : String(error) });
    }
  });

  // Download and parse a Word document from Supabase
  app.post("/api/supabase/parse-document", async (req, res) => {
    try {
      const { bucketName, filePath } = req.body;

      if (!bucketName || !filePath) {
        return res.status(400).json({ error: "bucketName and filePath are required" });
      }

      // Download document from Supabase
      const buffer = await downloadDocxFromStorage(bucketName, filePath);
      
      if (!buffer) {
        return res.status(404).json({ error: "Document not found in Supabase storage" });
      }

      // Extract text from Word document
      const rawText = await extractTextFromDocx(buffer);
      const cleanedText = cleanDocumentText(rawText);

      res.json({
        text: cleanedText,
        characterCount: cleanedText.length,
        wordCount: cleanedText.split(/\s+/).length,
      });
    } catch (error) {
      console.error("Error parsing document:", error);
      res.status(500).json({ error: "Failed to parse document" });
    }
  });

  // Generate agent definition from document text
  app.post("/api/agent/generate-definition", async (req, res) => {
    try {
      // Check required credentials
      if (!process.env.OPENAI_API_KEY) {
        return res.status(400).json({ 
          error: "OpenAI API key not configured. Please set OPENAI_API_KEY in environment variables." 
        });
      }

      if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
        return res.status(400).json({ 
          error: "Supabase credentials not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in environment variables." 
        });
      }

      const { documentText, bucketName, filePath, saveToSupabase = true, fetchSources = true } = req.body;

      let textToAnalyze = documentText;

      // If bucket and file path provided, download and parse the document
      if (!documentText && bucketName && filePath) {
        const buffer = await downloadDocxFromStorage(bucketName, filePath);
        
        if (!buffer) {
          return res.status(404).json({ 
            error: `Document not found in Supabase storage. Bucket: '${bucketName}', Path: '${filePath}'` 
          });
        }

        const rawText = await extractTextFromDocx(buffer);
        textToAnalyze = cleanDocumentText(rawText);
      }

      if (!textToAnalyze) {
        return res.status(400).json({ 
          error: "Either documentText or bucketName+filePath must be provided" 
        });
      }

      // Extract URLs from document
      const urls = extractUrls(textToAnalyze);
      console.log(`Found ${urls.length} URLs in document`);

      let sourcesCache: SourcesCache | undefined;
      let existingCache = null;

      // Fetch sources if requested and URLs exist
      if (fetchSources && urls.length > 0) {
        // Try to load existing sources cache first
        existingCache = await getSourcesCache();
        
        if (existingCache) {
          console.log("Using existing sources cache from Supabase");
          sourcesCache = existingCache;
        } else {
          console.log("No existing cache - fetching sources now (this may take a while)...");
          
          // Fetch sources from URLs
          sourcesCache = await fetchMultipleSources(urls, 10);
          
          // Save sources cache to Supabase
          await uploadSourcesCache(sourcesCache);
          console.log("Sources cache saved to Supabase");
        }
      }

      // Generate agent definition using OpenAI (with sources if available)
      const agentDefinition = await buildAgentDefinitionFromDocument(textToAnalyze, sourcesCache);

      // Validate the generated definition
      if (!agentDefinition.name || !agentDefinition.description || !agentDefinition.systemPrompt) {
        console.error("Invalid agent definition generated:", agentDefinition);
        return res.status(500).json({ 
          error: "Generated agent definition is invalid - missing required fields" 
        });
      }

      // Save to Supabase as agent-config.json if requested
      if (saveToSupabase) {
        const configJson = JSON.stringify(agentDefinition, null, 2);
        console.log("📝 Saving generated agent to Supabase (agent-configs/agent-config.json)...");
        const uploadSuccess = await uploadAgentConfig(configJson);
        
        if (uploadSuccess) {
          console.log("✅ Agent configuration saved successfully - this is now the ACTIVE agent!");
        } else {
          console.warn("❌ Failed to upload agent config to Supabase, but continuing");
        }
      }

      res.json({
        ...agentDefinition,
        meta: {
          urlsFound: urls.length,
          sourcesFetched: sourcesCache ? Object.keys(sourcesCache).length : 0,
          usedCache: !!existingCache,
        }
      });
    } catch (error) {
      console.error("Error generating agent definition:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to generate agent definition";
      res.status(500).json({ error: errorMessage });
    }
  });

  // Social Connections Routes
  
  // Get all social connections (strip refresh tokens for security)
  app.get("/api/social-connections", async (req, res) => {
    try {
      const connections = await storage.getAllSocialConnections();
      // Don't expose refresh tokens to frontend for security
      const sanitized = connections.map(conn => ({
        ...conn,
        refreshToken: undefined,
      }));
      res.json(sanitized);
    } catch (error) {
      console.error("Error fetching social connections:", error);
      res.status(500).json({ error: "Failed to fetch social connections" });
    }
  });

  // Create a new social connection
  app.post("/api/social-connections", async (req, res) => {
    try {
      const connectionData = insertSocialConnectionSchema.parse(req.body);
      const connection = await storage.createSocialConnection(connectionData);
      // Don't expose refresh token to frontend for security
      const sanitized = {
        ...connection,
        refreshToken: undefined,
      };
      res.json(sanitized);
    } catch (error) {
      console.error("Error creating social connection:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid connection data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create social connection" });
      }
    }
  });

  // Delete a social connection
  app.delete("/api/social-connections/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteSocialConnection(id);
      
      if (!success) {
        return res.status(404).json({ error: "Connection not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting social connection:", error);
      res.status(500).json({ error: "Failed to delete social connection" });
    }
  });

  // Facebook deauthorize callback - called when user removes app
  app.post("/api/facebook/deauthorize", async (req, res) => {
    try {
      const signedRequest = req.body.signed_request;
      
      if (!signedRequest) {
        console.warn("Deauthorize callback received without signed_request");
        return res.json({ success: true }); // Still return success to Facebook
      }

      // Parse the signed request to get user ID
      // Format: base64(signature).base64(payload)
      const [, payload] = signedRequest.split('.');
      const decodedPayload = Buffer.from(payload, 'base64').toString('utf-8');
      const data = JSON.parse(decodedPayload);
      const userId = data.user_id;

      if (userId) {
        // Find and delete the Facebook connection for this user
        const connections = await storage.getAllSocialConnections();
        const facebookConnection = connections.find(
          conn => conn.platform === 'facebook' && 
                  (conn.profileData as any)?.id === userId
        );

        if (facebookConnection) {
          await storage.deleteSocialConnection(facebookConnection.id);
          console.log(`✅ Deleted Facebook connection for user ${userId} (app deauthorized)`);
        }
      }

      // Return confirmation URL as required by Facebook
      const confirmationCode = data.user_id || 'unknown';
      res.json({
        url: `https://${req.get('host')}/data-deletion?confirmation=${confirmationCode}`,
        confirmation_code: confirmationCode
      });
    } catch (error) {
      console.error("Error in Facebook deauthorize callback:", error);
      // Still return success to Facebook even if we have an error
      res.json({ success: true });
    }
  });

  // Register OAuth routes
  app.use("/auth", oauthRouter);

  const httpServer = createServer(app);
  return httpServer;
}
