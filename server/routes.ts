import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { getAgentConfigFromReplitStorage, saveAgentConfigToReplitStorage, saveLatestResultToFile, getLatestResultFromFile, getResultsHistoryFromFile, OutputResult } from "./agentStorage";
import { executeAgentSearch } from "./agent";
import { searchRequestSchema, searchResultDataSchema, insertSocialConnectionSchema, agentConfigPushSchema } from "@shared/schema";
import { extractTextFromFile, extractUrls } from "./fileProcessor";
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
  // Get agent configuration from Replit Object Storage
  app.get("/api/agent/config", async (req, res) => {
    try {
      const config = await getAgentConfigFromReplitStorage();
      
      if (!config) {
        return res.status(404).json({ 
          error: "Agent configuration not found. Push a configuration via /api/agent/push or use the Agent Builder." 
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

  // Push agent configuration from Agent Forge
  app.post("/api/agent/push", async (req, res) => {
    try {
      const apiKey = req.headers["x-api-key"] || req.headers["authorization"]?.replace("Bearer ", "");
      const expectedKey = process.env.AGENTFORGE_API_KEY;

      // If API key is configured, require it; otherwise allow open access
      if (expectedKey && apiKey !== expectedKey) {
        return res.status(401).json({ error: "Invalid or missing API key" });
      }

      // Validate agent configuration with Zod schema
      const validationResult = agentConfigPushSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        const errors = validationResult.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ 
          error: "Invalid agent configuration",
          details: errors
        });
      }

      const agentConfig = validationResult.data;
      const configJson = JSON.stringify(agentConfig, null, 2);
      const saved = await saveAgentConfigToReplitStorage(configJson);

      if (!saved) {
        return res.status(500).json({ error: "Failed to save agent configuration" });
      }

      console.log(`✅ Agent configuration pushed from Agent Forge: "${agentConfig.name}"`);
      
      res.json({ 
        success: true, 
        message: "Agent configuration updated",
        agent: agentConfig.name,
        profileDefinition: agentConfig.profileDefinition
      });
    } catch (error) {
      console.error("Error in agent push:", error);
      res.status(500).json({ error: "Failed to push agent configuration" });
    }
  });

  // Execute agent search with optional file upload
  app.post("/api/agent/search", upload.single('file'), async (req, res) => {
    try {
      // Check Gemini AI configuration (via Replit AI Integrations)
      if (!process.env.AI_INTEGRATIONS_GEMINI_API_KEY) {
        return res.status(400).json({ 
          error: "Gemini AI not configured. This app uses Replit AI Integrations for Gemini access." 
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

      // Get agent configuration from Replit Object Storage (with fallback)
      console.log("🔍 Loading active agent configuration from Replit storage...");
      const configText = await getAgentConfigFromReplitStorage();
      
      let agentInstructions: string;
      
      if (!configText) {
        console.warn("⚠️  Agent configuration not found, using fallback instructions. Push a config from Agent Forge to customize.");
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

      // Validate AI response against schema
      try {
        searchResultDataSchema.parse(searchResults);
      } catch (validationError) {
        console.error("Gemini response validation failed:", validationError);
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

      // Get agent name and profile definition from config
      let agentName = "Unknown Agent";
      let profileDefinition = "Psychological Profile";
      try {
        if (configText) {
          const config = JSON.parse(configText);
          agentName = config.name || "Unknown Agent";
          profileDefinition = config.profileDefinition || "Psychological Profile";
        }
      } catch {}

      // Save to file storage for chaining to other agent apps
      const outputResult: OutputResult = {
        id: storedResult.id,
        profileDefinition,
        targetType: validatedData.targetType,
        targetName: validatedData.targetName,
        results: searchResults,
        timestamp: storedResult.createdAt.toISOString(),
        agentName,
      };
      await saveLatestResultToFile(outputResult);
      console.log(`📁 Result saved to file storage for agent chaining`);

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
                brsStatus: 'success',
                brsTone: result.response.tone_prompt || null,
                brsError: null,
                brsSentAt: new Date(),
              });
            } else if (result.error) {
              await storage.updateSearchResultBRS(storedResult.id, {
                brsStatus: 'error',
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

  // Check storage configuration status
  app.get("/api/storage/status", async (req, res) => {
    try {
      const config = await getAgentConfigFromReplitStorage();
      
      res.json({
        configured: !!config,
        agentName: config ? JSON.parse(config).name : null,
        pushEndpoint: "/api/agent/push",
        outputEndpoint: "/api/output/latest",
        hint: "Push agent configurations via POST to /api/agent/push"
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to check status" });
    }
  });

  // Output endpoints for chaining to other agent apps
  // Get the latest analysis result from file storage
  app.get("/api/output/latest", async (req, res) => {
    try {
      const result = await getLatestResultFromFile();
      
      if (!result) {
        return res.status(404).json({ 
          error: "No results available yet",
          hint: "Run an analysis first to generate output"
        });
      }

      res.json(result);
    } catch (error) {
      console.error("Error fetching latest output:", error);
      res.status(500).json({ error: "Failed to fetch latest output" });
    }
  });

  // Get results history from file storage (for other agent apps)
  app.get("/api/output/history", async (req, res) => {
    try {
      const history = await getResultsHistoryFromFile();
      res.json(history);
    } catch (error) {
      console.error("Error fetching output history:", error);
      res.status(500).json({ error: "Failed to fetch output history" });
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
