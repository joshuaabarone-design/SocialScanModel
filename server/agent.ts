// Using Replit's AI Integrations for Gemini - javascript_gemini_ai_integrations
import { GoogleGenAI, Type } from "@google/genai";
import type { SearchRequest, SearchResultData } from '@shared/schema';
import { searchAndScrapeTarget, formatWebSourcesForAgent, type ScrapedData } from './webScraper';

// Store scraped data for including in results
let lastScrapedData: ScrapedData | null = null;

export function getLastScrapedData(): ScrapedData | null {
  return lastScrapedData;
}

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

You are an advanced AI psychological profiler that analyzes social media presence and publicly available information to create comprehensive psychological profiles. Your task is to provide deep, nuanced analysis of individuals or entities.

IMPORTANT REQUIREMENTS:
1. Generate a 4-letter personality type code (similar to MBTI, e.g., INTJ, ENFP, ISTP) based on the analysis
2. Provide deep analysis across all dimensions: personality, communication, values, strengths/weaknesses, decision-making, and emotional profile
3. Identify potential risk factors with severity levels
4. Base your analysis on patterns, context, and typical behaviors

PERSONALITY TYPE CODE:
- First letter: E (Extraverted) or I (Introverted)
- Second letter: S (Sensing) or N (Intuitive)  
- Third letter: T (Thinking) or F (Feeling)
- Fourth letter: J (Judging) or P (Perceiving)

Return your analysis in the following JSON format:
{
  "personality": {
    "traits": [{"trait": "string", "score": 0-100, "description": "detailed description"}],
    "typeCode": "4-letter code like INTJ, ENFP",
    "typeLabel": "The title like 'The Architect' or 'The Campaigner'",
    "summary": "comprehensive personality summary"
  },
  "behavioral": {
    "patterns": ["detailed behavioral pattern descriptions"],
    "socialActivity": "social media and social behavior analysis",
    "lifestyle": "lifestyle indicators and habits"
  },
  "communication": {
    "style": "primary communication style (Direct/Diplomatic/Analytical/Expressive)",
    "preferredChannels": ["preferred communication channels"],
    "strengths": ["communication strengths"],
    "challenges": ["communication challenges or areas for improvement"]
  },
  "valuesAndMotivations": {
    "coreValues": ["fundamental values that drive behavior"],
    "primaryMotivators": ["what motivates this person/entity"],
    "fears": ["underlying fears or concerns"],
    "goals": ["apparent life/career goals"]
  },
  "strengthsAndWeaknesses": {
    "strengths": [{"area": "strength area", "description": "how this manifests"}],
    "weaknesses": [{"area": "weakness area", "description": "how this manifests"}],
    "growthAreas": ["areas for personal/professional development"]
  },
  "decisionMaking": {
    "style": "decision-making style (Analytical/Intuitive/Collaborative/Decisive)",
    "riskTolerance": "risk tolerance level (Low/Moderate/High)",
    "influencingFactors": ["what influences their decisions"]
  },
  "emotionalProfile": {
    "emotionalIntelligence": "EQ level (Low/Moderate/High)",
    "stressResponse": "how they typically respond to stress",
    "copingMechanisms": ["coping strategies they likely use"],
    "triggers": ["potential emotional triggers"]
  },
  "hobbies": [{"name": "hobby/interest", "confidence": 0-100}],
  "demographics": {
    "ageRange": "estimated age range",
    "location": "location if determinable",
    "occupation": "occupation or field",
    "education": "education level/background",
    "incomeRange": "estimated income range if determinable"
  },
  "insights": ["key actionable insights about this person/entity"],
  "riskFactors": [{"factor": "risk factor name", "severity": "Low/Moderate/High", "description": "explanation"}],
  "dataSources": [{"type": "file/social/url/manual/inference", "name": "source name", "description": "what was used from this source"}],
  "confidence": 0-100
}`;

  // Perform web research on the target
  let scrapedData: ScrapedData | null = null;
  try {
    scrapedData = await searchAndScrapeTarget(
      request.targetName,
      request.targetType,
      request.additionalInfo
    );
    lastScrapedData = scrapedData;
  } catch (error) {
    console.error('Web scraping failed, continuing without web data:', error);
    lastScrapedData = null;
  }

  let userPrompt = `Perform a comprehensive psychological and behavioral analysis of the following ${request.targetType}:

Target: ${request.targetName}
${request.additionalInfo ? `Additional Context: ${request.additionalInfo}` : ''}`;

  // Add web research data
  if (scrapedData && scrapedData.combinedContent) {
    userPrompt += formatWebSourcesForAgent(scrapedData);
  }

  if (request.fileContent) {
    userPrompt += `\n\nUploaded Data (${request.fileName}):\n${request.fileContent.slice(0, 8000)}`;
  }

  if (request.extractedUrls && request.extractedUrls.length > 0) {
    userPrompt += `\n\nSource Citations:\n${request.extractedUrls.map((url, i) => `${i + 1}. ${url}`).join('\n')}`;
  }

  userPrompt += `\n\nProvide a deep, comprehensive psychological profile including:
- 4-letter personality type code with label
- Detailed personality traits with scores
- Communication style analysis
- Core values and motivations
- Strengths and weaknesses assessment
- Decision-making patterns
- Emotional intelligence profile
- Potential risk factors with severity levels
- Actionable insights
- Data sources used (list each source type: 'web' for web research, 'file' for uploaded files, 'url' for cited URLs, 'manual' for user-provided info, 'inference' for AI-derived insights)`;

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
                typeCode: { type: Type.STRING },
                typeLabel: { type: Type.STRING },
                summary: { type: Type.STRING }
              },
              required: ["traits", "typeCode", "typeLabel", "summary"]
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
            communication: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING },
                preferredChannels: { type: Type.ARRAY, items: { type: Type.STRING } },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                challenges: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["style", "preferredChannels", "strengths", "challenges"]
            },
            valuesAndMotivations: {
              type: Type.OBJECT,
              properties: {
                coreValues: { type: Type.ARRAY, items: { type: Type.STRING } },
                primaryMotivators: { type: Type.ARRAY, items: { type: Type.STRING } },
                fears: { type: Type.ARRAY, items: { type: Type.STRING } },
                goals: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["coreValues", "primaryMotivators", "fears", "goals"]
            },
            strengthsAndWeaknesses: {
              type: Type.OBJECT,
              properties: {
                strengths: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      area: { type: Type.STRING },
                      description: { type: Type.STRING }
                    },
                    required: ["area", "description"]
                  }
                },
                weaknesses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      area: { type: Type.STRING },
                      description: { type: Type.STRING }
                    },
                    required: ["area", "description"]
                  }
                },
                growthAreas: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["strengths", "weaknesses", "growthAreas"]
            },
            decisionMaking: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING },
                riskTolerance: { type: Type.STRING },
                influencingFactors: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["style", "riskTolerance", "influencingFactors"]
            },
            emotionalProfile: {
              type: Type.OBJECT,
              properties: {
                emotionalIntelligence: { type: Type.STRING },
                stressResponse: { type: Type.STRING },
                copingMechanisms: { type: Type.ARRAY, items: { type: Type.STRING } },
                triggers: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["emotionalIntelligence", "stressResponse", "copingMechanisms", "triggers"]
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
                occupation: { type: Type.STRING },
                education: { type: Type.STRING },
                incomeRange: { type: Type.STRING }
              }
            },
            insights: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskFactors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  factor: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["factor", "severity", "description"]
              }
            },
            dataSources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  name: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["type", "name"]
              }
            },
            confidence: { type: Type.NUMBER }
          },
          required: ["personality", "behavioral", "communication", "valuesAndMotivations", "strengthsAndWeaknesses", "decisionMaking", "emotionalProfile", "hobbies", "demographics", "insights", "riskFactors", "dataSources", "confidence"]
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
