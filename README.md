# IntelliSRS

> Intelligent SRS processing from upload to project plan in minutes.

## Overview
IntelliSRS is a web app that turns a Software Requirements Specification (SRS) into structured project artifacts. Upload an SRS and get auto-extracted requirements, actors and entities, UML-style diagrams, code skeletons, effort estimates, risks, and sprint planning.

## Key Features
- Requirement extraction with unique IDs and categories
- Actors and domain entities discovery
- UML and ER-style diagrams plus code skeleton export
- Effort and cost estimation with confidence ranges
- Risk analysis with mitigations
- Sprint planning and timeline breakdown

## Tech Stack
- React 19 + TanStack Router/Start
- Vite + TypeScript
- Tailwind CSS + Radix UI
- Supabase for auth and data
- Mermaid for diagrams

## Project Structure
- src/routes: application routes (landing, auth, dashboard, projects)
- src/components: UI and app shell components
- src/lib: auth and server utilities
- supabase: migrations and config

## Quick Start
### Prerequisites
- Node.js 18+ and npm (or Bun)

### Install
```bash
npm install
```

### Environment Setup
1. Copy .env to .env.local.
2. Update the following keys in .env.local:
   - SUPABASE_URL
   - SUPABASE_PUBLISHABLE_KEY
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_PUBLISHABLE_KEY
   - VITE_SUPABASE_PROJECT_ID
   - XAI_API_KEY

### Run
```bash
npm run dev
```
Open http://localhost:5173.

## Scripts
- npm run dev: start dev server
- npm run build: production build
- npm run preview: preview build
- npm run lint: lint
- npm run format: format code

## Execution Steps (PDF)
A one-page PDF is included at Execution-Steps.pdf.

## Notes
- Supabase is required for authentication and project storage.
- Keep secrets in .env.local and avoid committing them.
