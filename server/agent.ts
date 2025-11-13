import OpenAI from 'openai';
import type { SearchRequest, SearchResultData } from '@shared/schema';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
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

  const userPrompt = `Analyze the following ${request.targetType}:

Target: ${request.targetName}
${request.additionalInfo ? `Additional Information: ${request.additionalInfo}` : ''}

Please provide a comprehensive psychological and behavioral profile based on typical patterns and publicly available information about this ${request.targetType}.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const responseContent = completion.choices[0]?.message?.content;
    
    if (!responseContent) {
      throw new Error('No response from OpenAI');
    }

    const result = JSON.parse(responseContent);
    return result as SearchResultData;
  } catch (error) {
    console.error('Error executing agent search:', error);
    throw new Error('Failed to execute agent search');
  }
}
