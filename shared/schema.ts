import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Agent configuration schema
export const agentConfigs = pgTable("agent_configs", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  instructions: text("instructions").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAgentConfigSchema = createInsertSchema(agentConfigs).omit({
  id: true,
  createdAt: true,
});

export type InsertAgentConfig = z.infer<typeof insertAgentConfigSchema>;
export type AgentConfig = typeof agentConfigs.$inferSelect;

// Agent configuration validation schema for /api/agent/push
export const agentConfigPushSchema = z.object({
  name: z.string().min(1, "Agent name is required"),
  profileDefinition: z.string().optional().default("Psychological Profile"),
  description: z.string().optional(),
  systemPrompt: z.string().optional(),
  instructions: z.string().optional(),
  version: z.string().optional(),
}).refine(
  (data) => data.systemPrompt || data.instructions,
  { message: "Either systemPrompt or instructions must be provided" }
);

export type AgentConfigPush = z.infer<typeof agentConfigPushSchema>;

// Search request schema
export const searchRequestSchema = z.object({
  targetType: z.enum(["person", "entity"]),
  targetName: z.string().min(1, "Target name is required"),
  additionalInfo: z.string().optional(),
  fileContent: z.string().optional(),
  fileName: z.string().optional(),
  extractedUrls: z.array(z.string()).optional(),
  socialConnectionId: z.string().optional(),
});

export type SearchRequest = z.infer<typeof searchRequestSchema>;

// Search result schema
export const searchResults = pgTable("search_results", {
  id: varchar("id").primaryKey(),
  targetType: text("target_type").notNull(),
  targetName: text("target_name").notNull(),
  results: jsonb("results").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  brsStatus: text("brs_status"),
  brsTone: text("brs_tone"),
  brsError: text("brs_error"),
  brsSentAt: timestamp("brs_sent_at"),
});

export const insertSearchResultSchema = createInsertSchema(searchResults).omit({
  id: true,
  createdAt: true,
});

export type InsertSearchResult = z.infer<typeof insertSearchResultSchema>;
export type SearchResult = typeof searchResults.$inferSelect;

// Result data structure - expanded depth analysis
// Note: New fields are optional for backward compatibility with older results
export const searchResultDataSchema = z.object({
  personality: z.object({
    traits: z.array(z.object({
      trait: z.string(),
      score: z.number(),
      description: z.string(),
    })),
    type: z.string().optional(), // Legacy field for backward compatibility
    typeCode: z.string().optional(), // 4-letter personality code (e.g., INTJ, ENFP)
    typeLabel: z.string().optional(), // Full label (e.g., "The Architect", "The Campaigner")
    summary: z.string(),
  }),
  behavioral: z.object({
    patterns: z.array(z.string()),
    socialActivity: z.string(),
    lifestyle: z.string(),
  }),
  communication: z.object({
    style: z.string(), // Direct, diplomatic, analytical, expressive, etc.
    preferredChannels: z.array(z.string()), // Email, phone, in-person, text
    strengths: z.array(z.string()),
    challenges: z.array(z.string()),
  }).optional(),
  valuesAndMotivations: z.object({
    coreValues: z.array(z.string()),
    primaryMotivators: z.array(z.string()),
    fears: z.array(z.string()),
    goals: z.array(z.string()),
  }).optional(),
  strengthsAndWeaknesses: z.object({
    strengths: z.array(z.object({
      area: z.string(),
      description: z.string(),
    })),
    weaknesses: z.array(z.object({
      area: z.string(),
      description: z.string(),
    })),
    growthAreas: z.array(z.string()),
  }).optional(),
  decisionMaking: z.object({
    style: z.string(), // Analytical, intuitive, collaborative, decisive
    riskTolerance: z.string(), // Low, moderate, high
    influencingFactors: z.array(z.string()),
  }).optional(),
  emotionalProfile: z.object({
    emotionalIntelligence: z.string(), // Low, moderate, high
    stressResponse: z.string(),
    copingMechanisms: z.array(z.string()),
    triggers: z.array(z.string()),
  }).optional(),
  hobbies: z.array(z.object({
    name: z.string(),
    confidence: z.number(),
  })),
  demographics: z.object({
    ageRange: z.string().optional(),
    location: z.string().optional(),
    occupation: z.string().optional(),
    education: z.string().optional(),
    incomeRange: z.string().optional(),
  }).optional(),
  insights: z.array(z.string()),
  riskFactors: z.array(z.object({
    factor: z.string(),
    severity: z.string(), // Low, moderate, high
    description: z.string(),
  })).optional(),
  dataSources: z.array(z.object({
    type: z.string(), // 'web', 'file', 'social', 'url', 'manual', 'inference'
    name: z.string(),
    description: z.string().optional(),
  })).optional(),
  confidence: z.number(),
});

export type SearchResultData = z.infer<typeof searchResultDataSchema>;

// Social media connections schema
export const socialConnections = pgTable("social_connections", {
  id: varchar("id").primaryKey(),
  platform: text("platform").notNull(), // 'facebook', 'linkedin', etc.
  username: text("username"),
  accessToken: text("access_token").notNull(), // Encrypted OAuth token or API key
  tokenExpiry: timestamp("token_expiry"),
  refreshToken: text("refresh_token"),
  profileData: jsonb("profile_data"), // Cached profile info
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSocialConnectionSchema = createInsertSchema(socialConnections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSocialConnection = z.infer<typeof insertSocialConnectionSchema>;
export type SocialConnection = typeof socialConnections.$inferSelect;
