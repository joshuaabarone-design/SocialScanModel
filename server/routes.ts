import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { getAgentConfigFromStorage } from "./supabase";
import { executeAgentSearch } from "./agent";
import { searchRequestSchema, searchResultDataSchema } from "@shared/schema";
import { extractTextFromFile, extractUrls } from "./fileProcessor";
import { z } from "zod";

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

      // Validate request body
      const validatedData = searchRequestSchema.parse(requestData);

      // Get agent configuration from Supabase (with fallback)
      const configText = await getAgentConfigFromStorage();
      
      let agentInstructions: string;
      
      if (!configText) {
        console.warn("Agent configuration not found in Supabase, using fallback instructions");
        agentInstructions = "You are an expert psychological analyst specializing in behavioral profiling and personality assessment. Your task is to analyze individuals or organizations based on the information provided and generate comprehensive psychological profiles.\n\nWhen analyzing targets:\n- Consider personality traits, behavioral patterns, values, and motivations\n- Identify hobbies, interests, and lifestyle preferences\n- Assess demographic characteristics and professional tendencies\n- Base your analysis on both explicit information and implicit patterns\n- Provide specific, actionable insights rather than generic statements\n- Use evidence-based psychological frameworks when appropriate\n\nYour analysis should be thorough, nuanced, and grounded in the available data while acknowledging limitations.";
      } else {
        try {
          const config = JSON.parse(configText);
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

  const httpServer = createServer(app);
  return httpServer;
}
