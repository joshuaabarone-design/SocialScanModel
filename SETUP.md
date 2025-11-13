# GPT Agent Setup Guide

## Overview

This application uses a GPT-powered agent that retrieves its configuration from Supabase Storage and performs social media analysis on individuals or entities.

## Supabase Storage Setup

### 1. Create Storage Bucket

In your Supabase dashboard:

1. Go to **Storage** section
2. Create a new bucket named: `agent-configs`
3. Set the bucket to **Public** (or configure appropriate policies)

### 2. Upload Agent Configuration

Create a file named `agent-config.json` with the following structure:

```json
{
  "name": "Social Media Psychological Analyzer",
  "instructions": "You are an expert AI agent specialized in analyzing social media presence and publicly available information to create comprehensive psychological profiles. Your analysis focuses on:\n\n1. Personality traits based on content themes and visual preferences\n2. Behavioral patterns from posting habits and activity\n3. Hobby and interest detection from image content\n4. Lifestyle indicators from environment and context\n5. Demographic insights when available\n\nWhen analyzing individuals or entities:\n- Examine common social media patterns and archetypes\n- Consider visual themes, color preferences, and aesthetic choices\n- Analyze content topics and recurring themes\n- Identify behavioral patterns and social engagement styles\n- Provide confidence scores for each assessment\n\nBe thorough, professional, and base your analysis on observable patterns and publicly available information.",
  "version": "1.0",
  "created": "2025-01-13"
}
```

Upload this file to your `agent-configs` bucket in Supabase Storage.

### 3. Alternative Configuration Fields

The agent looks for instructions in these fields (in order):
- `instructions` (recommended)
- `prompt`
- Falls back to default if neither exists

You can customize the `instructions` field to fine-tune how the agent analyzes targets.

## Environment Variables

Make sure these are set in your Replit Secrets:

```
SUPABASE_URL=your-supabase-project-url
SUPABASE_ANON_KEY=your-supabase-anon-key
OPENAI_API_KEY=your-openai-api-key
```

## How It Works

1. **User Input**: User enters a person or entity name to analyze
2. **Config Retrieval**: Agent retrieves configuration from Supabase Storage (`agent-configs/agent-config.json`)
3. **GPT Processing**: OpenAI GPT-4o processes the configuration and input to generate analysis
4. **Result Storage**: Analysis results are stored in memory (or can be persisted)
5. **Display**: Comprehensive psychological profile is displayed to the user

## API Endpoints

- `GET /api/agent/config` - Retrieve agent configuration from Supabase
- `POST /api/agent/search` - Execute agent search (requires: `targetType`, `targetName`, optional: `additionalInfo`)
- `GET /api/search-results/:id` - Get specific search result
- `GET /api/search-results` - Get all search results (history)

## Customization

### Modify Agent Behavior

Edit the `instructions` field in your `agent-config.json` to change how the agent:
- Analyzes targets
- Weighs different factors
- Presents findings
- Determines confidence scores

### Add New Analysis Categories

Update the schema in `shared/schema.ts` to add new data fields to the analysis results.

## Example Usage

1. Navigate to the search page
2. Select "Individual Person" or "Company/Brand"
3. Enter the target name (e.g., "Elon Musk", "Nike")
4. Optionally add additional context
5. Click "Execute Agent Search"
6. View comprehensive psychological analysis

## Notes

- The agent does NOT have direct access to social media APIs
- Analysis is based on patterns and publicly available information
- Results are for demonstration purposes
- Confidence scores indicate the agent's certainty in its assessments
