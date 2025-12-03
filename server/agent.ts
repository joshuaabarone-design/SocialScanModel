// Using Replit's AI Integrations for Gemini - javascript_gemini_ai_integrations
import { GoogleGenAI, Type } from "@google/genai";
import type { SearchRequest, SearchResultData } from '@shared/schema';

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export async function executeAgentSearch(
  request: SearchRequest,
  agentInstructions: string
): Promise<SearchResultData> {
  const systemPrompt = `${agentInstructions}

You are an AI agent that analyzes social media presence and publicly available information to create psychological profiles. Your task is to search for information about individuals or entities and provide insights.

IMPORTANT: You do NOT have direct access to social media APIs or the ability to scrape websites. Instead, you should:
1. Provide analysis based on the type of information that would typically be found
2. Create realistic assessments of personality, behavior, and interests
3. Base your analysis on common patterns associated with the target type

Return your analysis in the following JSON format:
{
  "personality": {
    "traits": [{"trait": "string", "score": number (0-100), "description": "string"}],
    "type": "string (optional personality type)",
    "summary": "string"
  },
  "behavioral": {
    "patterns": ["string array of behavioral patterns"],
    "socialActivity": "string describing social media activity patterns",
    "lifestyle": "string describing lifestyle indicators"
  },
  "hobbies": [{"name": "string", "confidence": number (0-100)}],
  "demographics": {
    "ageRange": "string (optional)",
    "location": "string (optional)",
    "occupation": "string (optional)"
  },
  "insights": ["string array of key insights"],
  "confidence": number (0-100, overall confidence in the analysis)
}`;

  let userPrompt = `Analyze the following ${request.targetType}:

Target: ${request.targetName}
${request.additionalInfo ? `Additional Information: ${request.additionalInfo}` : ''}`;

  if (request.fileContent) {
    userPrompt += `\n\nUploaded File (${request.fileName}):\n${request.fileContent.slice(0, 5000)}`;
  }

  if (request.extractedUrls && request.extractedUrls.length > 0) {
    userPrompt += `\n\nSource Citations (URLs found in the file):\n${request.extractedUrls.map((url, i) => `${i + 1}. ${url}`).join('\n')}`;
  }

  userPrompt += `\n\nPlease provide a comprehensive psychological and behavioral profile based on the information provided above and typical patterns about this ${request.targetType}.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            personality: {
              type: Type.OBJECT,
              properties: {
                traits: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      trait: { type: Type.STRING },
                      score: { type: Type.NUMBER },
                      description: { type: Type.STRING }
                    },
                    required: ["trait", "score", "description"]
                  }
                },
                type: { type: Type.STRING },
                summary: { type: Type.STRING }
              },
              required: ["traits", "summary"]
            },
            behavioral: {
              type: Type.OBJECT,
              properties: {
                patterns: { type: Type.ARRAY, items: { type: Type.STRING } },
                socialActivity: { type: Type.STRING },
                lifestyle: { type: Type.STRING }
              },
              required: ["patterns", "socialActivity", "lifestyle"]
            },
            hobbies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  confidence: { type: Type.NUMBER }
                },
                required: ["name", "confidence"]
              }
            },
            demographics: {
              type: Type.OBJECT,
              properties: {
                ageRange: { type: Type.STRING },
                location: { type: Type.STRING },
                occupation: { type: Type.STRING }
              }
            },
            insights: { type: Type.ARRAY, items: { type: Type.STRING } },
            confidence: { type: Type.NUMBER }
          },
          required: ["personality", "behavioral", "hobbies", "demographics", "insights", "confidence"]
        }
      }
    });

    const responseContent = response.text;
    
    if (!responseContent) {
      throw new Error('No response from Gemini');
    }

    const result = JSON.parse(responseContent);
    return result as SearchResultData;
  } catch (error) {
    console.error('Error executing agent search:', error);
    throw new Error('Failed to execute agent search');
  }
}
