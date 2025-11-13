import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AgentDefinition {
  name: string;
  description: string;
  systemPrompt: string;
  knowledgeScope?: string[];
  behaviorRules?: string[];
  tasks?: string[];
  risksAndLimits?: string[];
}

export async function buildAgentDefinitionFromDocument(
  documentText: string,
  sourcesCache?: { [url: string]: string }
): Promise<AgentDefinition> {
  
  // Prepare sources summary for the prompt
  let sourcesBlock = '';
  if (sourcesCache && Object.keys(sourcesCache).length > 0) {
    const limitedSources: { [url: string]: string } = {};
    let count = 0;
    for (const [url, text] of Object.entries(sourcesCache)) {
      if (count >= 5) break;
      limitedSources[url] = text.slice(0, 3000);
      count++;
    }
    sourcesBlock = `\n\nFETCHED SOURCES (from URLs mentioned in document):\n${JSON.stringify(limitedSources, null, 2)}`;
  }

  const prompt = `You are designing an autonomous investigation agent based on a document${sourcesCache ? ' and its source materials' : ''}.

The document below describes an investigation or analysis project.
${sourcesCache ? 'You also have extra source material fetched from URLs mentioned in the document.' : ''}

Your job:
- Extract the purpose, scope, risks, methods, rules, and tasks from the ${sourcesCache ? 'document AND sources' : 'document'}
- Create a comprehensive AI agent configuration
- Generate a detailed system prompt that the agent will use

Return ONLY valid JSON with these keys:
- "name": A concise name for the agent (e.g., "Social Media Investigation Agent")
- "description": A brief description of what this agent does
- "systemPrompt": A comprehensive system prompt that defines the agent's identity, capabilities, and behavior (this is the most important field - make it detailed and specific)
- "knowledgeScope": Array of strings describing what the agent knows about
- "behaviorRules": Array of strings describing how the agent should behave
- "tasks": Array of strings describing what tasks the agent can perform
- "risksAndLimits": Array of strings describing ethical boundaries and limitations

MAIN DOCUMENT (first 15,000 characters):
---
${documentText.slice(0, 15000)}
---${sourcesBlock}

Important: The systemPrompt should be comprehensive and include:
1. The agent's role and expertise
2. What it analyzes and how
3. Specific guidelines for output format
4. Ethical considerations and limitations
5. Any domain-specific knowledge from the document${sourcesCache ? ' and sources' : ''}
`;

  const systemMessage = `You are an expert at designing AI agent configurations. 
You create detailed, well-structured system prompts that define agent behavior.
Output ONLY valid JSON matching the exact schema requested.
Make the systemPrompt field particularly detailed and actionable.${sourcesCache ? ' Use both the document and fetched sources to create a deep, well-informed agent.' : ''}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemMessage },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const responseContent = completion.choices[0]?.message?.content;
    
    if (!responseContent) {
      throw new Error('No response from OpenAI');
    }

    const agentDef = JSON.parse(responseContent);
    
    // Validate required fields
    if (!agentDef.name || !agentDef.description || !agentDef.systemPrompt) {
      throw new Error('Invalid agent definition - missing required fields');
    }

    return agentDef as AgentDefinition;
  } catch (error) {
    console.error('Error building agent definition:', error);
    throw new Error('Failed to build agent definition from document');
  }
}
