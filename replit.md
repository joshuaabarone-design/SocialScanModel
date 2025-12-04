# PsyProfile - AI-Powered Social Media Analysis Tool

## Overview

PsyProfile is an AI-powered web application designed for psychological profiling and behavioral analysis using social media data. It leverages Google's Gemini AI models to generate comprehensive psychological profiles, including personality traits, behavioral patterns, hobbies, and demographic insights. The application integrates with social media platforms like Facebook and LinkedIn to automatically fetch profile data, and allows for centralized agent management through Agent Forge. Results are presented via a modern dashboard with data visualizations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

**Framework**: React 18 with TypeScript and Vite.
**Routing**: Wouter for client-side routing (`/`, `/search`, `/results/:id`, `/history`, `/connections`).
**State Management**: TanStack Query for server state and React hooks for local state.
**UI**: Radix UI, shadcn/ui with Tailwind CSS, and a custom design system based on Material Design. Uses Inter and Space Grotesk fonts, with light/dark theme support.
**Design Pattern**: Component-driven architecture.

### Backend

**Server Framework**: Express.js on Node.js.
**API**: RESTful endpoints for agent configuration (`GET /api/agent/config`, `POST /api/agent/push`), analysis execution (`POST /api/agent/search`), results retrieval (`GET /api/search-results`, `GET /api/search-results/:id`, `GET /api/output/latest`, `GET /api/output/history`), and storage status (`GET /api/storage/status`).
**Agent System**: Gemini AI integration for analysis, with instructions stored in `data/agent-config.json`. Supports structured JSON output via Zod validation.
**Web Research**: Google Custom Search API for comprehensive web research, URL following, web scraping using `jsdom`, Wikipedia API, DuckDuckGo Instant Answer API, Wikidata, and Google News RSS. Extracts quotes and news headlines.
**File/URL Processing**: Handles file uploads (Multer) and URL extraction from user input for citation.
**Data Validation**: Zod schemas for request and result validation.
**Data Storage**: In-memory storage (`MemStorage`) for search results and social connections. Drizzle ORM is configured for future PostgreSQL integration.
**Social Media Integration**: OAuth 2.0 for Facebook and LinkedIn with CSRF protection and automatic token refresh. Manual access token entry is also supported. Tokens are currently stored in-memory.
**BRS Integration**: Asynchronously forwards psychological profile data to a configured BRS system with retry logic.

### Key Architectural Decisions

**Agent Configuration**: Local `data/agent-config.json` combined with Agent Forge pushes (`/api/agent/push`) for flexible, centralized agent management.
**Storage Strategy**: Currently uses in-memory storage for simplicity, with a planned migration path to persistent PostgreSQL via Drizzle ORM.
**Monorepo Structure**: Shared types in `/shared` for full-stack type safety.
**Component Library**: shadcn/ui for full control and customization of UI components.

## External Dependencies

### Third-Party Services

**Gemini AI**: Primary AI agent for psychological analysis via Replit AI Integrations (model: `gemini-2.5-flash`).
**Google Custom Search API**: For web research and data gathering.
**Wikipedia API**: For authoritative biographical content.
**DuckDuckGo Instant Answer API**: For supplementary information.
**Wikidata**: For additional structured data.
**Google News RSS**: For recent news headlines.

### Database Infrastructure

**Drizzle ORM**: Configured for type-safe PostgreSQL access; currently unused but provides a migration path.
**Neon Database**: Serverless PostgreSQL provider, configured as a dialect for Drizzle ORM.

### Key Libraries

**Validation**: Zod.
**Date Handling**: date-fns.
**HTTP Client**: Native Fetch API.
**Styling**: Tailwind CSS, `class-variance-authority`.
**Icons**: Lucide React.