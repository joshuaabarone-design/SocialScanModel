# PsyProfile - AI-Powered Social Media Analysis Tool

## Overview

PsyProfile is an AI-powered web application that performs psychological profiling and behavioral analysis of individuals or entities based on social media data. The application uses Google's Gemini AI models as intelligent agents that analyze targets and generate comprehensive psychological profiles including personality traits, behavioral patterns, hobbies, and demographic insights.

**NEW: Social Media Integration** - Users can now connect their Facebook or LinkedIn accounts to automatically fetch profile data for analysis. The agent can access connected accounts directly instead of requiring manual data entry.

**Agent Forge Integration**: Agent configurations can be pushed directly from the Agent Forge app via `POST /api/agent/push`, enabling centralized agent management across multiple applications. The system stores agent configurations locally in `data/agent-config.json`. Results are presented through a modern dashboard interface with data visualizations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript using Vite as the build tool

**Routing**: Wouter for lightweight client-side routing with the following key routes:
- `/` and `/search` - Agent search interface
- `/results/:id` - Individual analysis results display
- `/history` - Search history listing
- `/connections` - Social media account management

**State Management**: 
- TanStack Query (React Query) for server state management, data fetching, and caching
- React hooks for local component state

**UI Component System**:
- Radix UI primitives for accessible, headless components
- shadcn/ui component library with Tailwind CSS for styling
- Custom design system based on Material Design principles combined with modern dashboard patterns
- Typography: Inter for UI/body text, Space Grotesk for headers
- Theme support with light/dark modes via context-based ThemeProvider

**Design Pattern**: Component-driven architecture with clear separation between:
- Page components (in `client/src/pages/`)
- Reusable UI components (in `client/src/components/`)
- shadcn/ui base components (in `client/src/components/ui/`)

### Backend Architecture

**Server Framework**: Express.js on Node.js

**API Structure**: RESTful endpoints with the following key routes:
- `GET /api/agent/config` - Retrieves current agent configuration
- `POST /api/agent/push` - Receives agent configurations from Agent Forge (no auth required)
- `POST /api/agent/search` - Executes Gemini agent analysis on a target (supports multipart/form-data for file uploads)
- `GET /api/search-results` - Retrieves all search history
- `GET /api/search-results/:id` - Retrieves specific search result by ID
- `GET /api/storage/status` - Check agent configuration status
- `GET /api/output/latest` - Get latest analysis result for chaining to other agent apps
- `GET /api/output/history` - Get history of analysis results (last 100)

**Agent System**: 
- Gemini AI integration for intelligent analysis (via Replit AI Integrations)
- Agent instructions stored locally in `data/agent-config.json`
- **Agent Forge Integration**: Configurations pushed via `POST /api/agent/push`
- Structured JSON response schema for analysis results enforced via Zod validation
- Fallback instructions if configuration is unavailable

**Expanded Analysis Output** (Deep Psychological Profile):
- **4-Letter Personality Code**: MBTI-style typing (e.g., INTJ, ENFP) with descriptive label
- **Personality Profile**: Traits with scores, summary
- **Communication Style**: Primary style, preferred channels, strengths/challenges
- **Values & Motivations**: Core values, motivators, fears, goals
- **Strengths & Weaknesses**: Detailed areas with descriptions, growth areas
- **Decision Making**: Style, risk tolerance, influencing factors
- **Emotional Profile**: EQ level, stress response, coping mechanisms, triggers
- **Risk Factors**: Identified risks with severity levels (Low/Moderate/High)
- **Behavioral Patterns**: Social activity, lifestyle, key patterns
- **Demographics**: Age range, location, occupation, education, income range
- **Hobbies & Interests**: Identified hobbies with confidence scores
- **Key Insights**: Actionable insights from the analysis

**Web Research & Data Gathering**:
- **Comprehensive Web Scraping**: Multi-category research for thorough analysis
- Implementation in `server/webScraper.ts` using jsdom for HTML parsing
- **Person Categories**: biography, career, personality, quotes, news, opinions, leadership, relationships
- **Entity Categories**: overview, culture, leadership, news, reputation, strategy, controversy, achievements
- **Wikipedia Integration**: Uses Wikipedia API for authoritative biographical content
- Fetches up to 12 sources with 5000 characters per page (8000 for Wikipedia)
- **Quote Extraction**: Automatically extracts notable quotes from content
- **News Headlines**: Extracts recent news headlines for context
- Content organized by category for structured analysis
- Adds 'web' type entries to data sources with cyan globe icon in UI

**File Upload and URL Processing** (User Uploads):
- Multer middleware for handling file uploads (max 5MB)
- Automatic text extraction from uploaded files (.txt, .md, .json, .csv)
- URL extraction using regex pattern matching
- Extracted URLs are passed to GPT as source citations only (URLs are NOT fetched to prevent SSRF attacks)

**Data Validation**: Zod schemas for runtime type checking of:
- Search requests (target type, name, additional info, file content, extracted URLs)
- Search results (personality, behavioral patterns, hobbies, demographics)
- Agent configuration

**Data Storage Strategy**: 
- In-memory storage (`MemStorage` class) for search results and social connections during runtime
- No persistent database currently implemented (Drizzle ORM configured but not actively used)
- Schema definitions exist in `shared/schema.ts` for PostgreSQL tables (agent_configs, search_results, social_connections)
- **Security Note**: Social media access tokens are currently stored in plaintext in memory and will be lost on server restart. For production use, implement encrypted persistent storage and proper OAuth refresh token flow.

**Social Media Integration**:
- **OAuth 2.0 Authentication** (Primary Method):
  - Secure OAuth flow for Facebook and LinkedIn with CSRF protection
  - State parameter validation to prevent CSRF attacks
  - In-memory state storage with automatic cleanup (10-minute expiration)
  - Automatic token refresh before expiration to maintain connectivity
  - One-time use state tokens for enhanced security
- **Manual Access Token Entry** (Fallback Method):
  - Alternative method for testing or when OAuth is not configured
  - Direct token input with username/profile name
- **Token Management**:
  - Tokens stored in-memory (MemStorage) for development/testing
  - **Security Note**: Tokens stored in plaintext in memory; will be lost on server restart
  - **Production Recommendation**: Implement encrypted persistent storage with proper OAuth refresh token flow
  - Automatic token refresh when expired (within 5 minutes of expiry)
  - LinkedIn: Uses refresh tokens for seamless renewal
  - Facebook: Exchanges short-lived for long-lived tokens (60-day expiry)
- **Profile Data Fetching**:
  - Error handling for expired tokens, rate limits, and API failures
  - Minimal data collection (name, headline, location only)
  - Profile data formatted and integrated into agent analysis
- **Optional Integration**: Users can still upload files or provide manual information without connecting accounts

**BRS (Behavioral Risk System) Integration**:
- **Purpose**: Automatically forwards psychological profile data to the owner's BRS system after each analysis completes
- **Implementation**: Async fire-and-forget pattern at `server/socialscan/bridgeToBRS.ts`
- **Configuration**: Requires both `BRS_API_URL` and `BRS_API_KEY` environment variables (validated together at startup)
- **Retry Logic**: 
  - 3 attempts with exponential backoff (1s, 2s, 4s capped at 10s max)
  - Retries only on transient failures (5xx, network errors)
  - Terminal failures (4xx) logged and stored without retry
- **Metadata Storage**: 
  - `brsStatus`: "success" | "error" | null
  - `brsTone`: tone_prompt from BRS (populated on success)
  - `brsError`: error message (populated on failure)
  - `brsSentAt`: timestamp of delivery attempt
- **Behavior**: Analysis succeeds regardless of BRS status; failures don't impact user-facing results
- **Security**: BRS credentials stored in Replit Secrets; payload includes target metadata, analysis results, and request context

### Key Architectural Decisions

**Agent Configuration via Local Storage + Agent Forge**:
- **Problem**: Need flexible agent behavior without redeployment
- **Solution**: Store agent instructions locally in `data/agent-config.json`; accept pushes from Agent Forge via `/api/agent/push`
- **Rationale**: Enables centralized agent management across apps; separates configuration from code; no external storage dependencies
- **Trade-offs**: Configuration lost if data directory is cleared; no built-in versioning (rely on Agent Forge for that)

**In-Memory vs. Persistent Storage**:
- **Current Choice**: In-memory storage implementation
- **Rationale**: Simplifies initial development; reduces infrastructure dependencies
- **Future Path**: Database schema defined for PostgreSQL via Drizzle ORM suggests migration to persistent storage is planned
- **Trade-offs**: Data lost on server restart; not suitable for production without persistence layer

**Monorepo Structure with Shared Types**:
- **Pattern**: Shared schema definitions in `/shared` directory consumed by both client and server
- **Benefit**: Single source of truth for data structures; type safety across full stack
- **Implementation**: Zod schemas generate TypeScript types used throughout application

**Component Library Strategy**:
- **Choice**: shadcn/ui (copy-paste components) rather than packaged library
- **Rationale**: Full control over component code; no additional bundle size; easy customization
- **Trade-offs**: Manual updates required; more code to maintain locally

## OAuth Configuration

### Setting Up OAuth (Optional)

The application supports OAuth 2.0 authentication for Facebook and LinkedIn. To enable OAuth:

**Facebook OAuth Setup**:
1. Create a Facebook App at https://developers.facebook.com/
2. Add "Facebook Login" product to your app
3. Configure OAuth redirect URI: `https://your-domain.com/auth/facebook/callback`
4. Set environment variables:
   - `FACEBOOK_APP_ID`: Your Facebook App ID
   - `FACEBOOK_APP_SECRET`: Your Facebook App Secret
5. Request permissions: `public_profile`, `email`

**LinkedIn OAuth Setup**:
1. Create a LinkedIn App at https://www.linkedin.com/developers/
2. Add OAuth 2.0 redirect URL: `https://your-domain.com/auth/linkedin/callback`
3. Set environment variables:
   - `LINKEDIN_CLIENT_ID`: Your LinkedIn Client ID
   - `LINKEDIN_CLIENT_SECRET`: Your LinkedIn Client Secret
4. Request scopes: `openid`, `profile`, `email`, `offline_access`
   - **Important**: The `offline_access` scope is required to receive refresh tokens for automatic token renewal

**Security Features**:
- CSRF protection via cryptographically secure state parameters (64-character hex)
- State tokens are single-use and expire after 10 minutes
- Automatic cleanup of expired state tokens every minute
- Token refresh mechanism to maintain long-term connectivity

**Fallback**: If OAuth is not configured, users can manually enter access tokens obtained from the respective platforms.

## External Dependencies

### Third-Party Services

**Gemini AI (via Replit AI Integrations)**:
- **Purpose**: AI agent for psychological analysis
- **Integration**: Google GenAI SDK with Replit AI Integrations
- **Configuration**: Uses `AI_INTEGRATIONS_GEMINI_BASE_URL` and `AI_INTEGRATIONS_GEMINI_API_KEY` (auto-configured)
- **Model**: gemini-2.5-flash for fast, efficient analysis
- **Usage**: Generates structured psychological profiles with JSON schema enforcement

### Database Infrastructure

**Drizzle ORM**:
- **Purpose**: Type-safe PostgreSQL database access layer
- **Status**: Configured but not actively used (in-memory storage currently handles data)
- **Schema**: Defined for `agent_configs` and `search_results` tables
- **Future Use**: Migration path exists for persistent storage via `DATABASE_URL` environment variable

**Neon Database**:
- **Purpose**: Serverless PostgreSQL provider
- **Package**: `@neondatabase/serverless` included in dependencies
- **Status**: Configured as dialect in `drizzle.config.ts`

### Key Libraries

- **Validation**: Zod for schema validation and TypeScript type generation
- **Date Handling**: date-fns for date formatting and manipulation
- **HTTP Client**: Native fetch API with custom wrappers in `queryClient.ts`
- **Styling**: Tailwind CSS with class-variance-authority for variant management
- **Icons**: Lucide React for consistent icon set

### Development Dependencies

- **Build Tool**: Vite with React plugin
- **Type Checking**: TypeScript with strict mode enabled
- **Linting/Formatting**: Configured via tsconfig (not shown in files)
- **Replit Integration**: Custom Vite plugins for development banner and cartographer