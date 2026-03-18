# Gift Logic

An AI-powered gifting web app that helps users find thoughtful, personalized gifts. Built with React+Vite frontend, Express API, PostgreSQL+Drizzle ORM, and Replit AI Integrations (OpenAI — no user API key needed).

## Architecture

### Monorepo Structure (pnpm workspaces)

```
artifacts/
  gift-logic/       # React+Vite frontend (preview: /)
  api-server/       # Express API server (port 8080)
lib/
  api-spec/         # OpenAPI spec + orval codegen config
  api-client-react/ # Generated React Query hooks (from OpenAPI)
  api-zod/          # Generated Zod schemas (from OpenAPI)
  db/               # Drizzle ORM + PostgreSQL schema
  replit-auth-web/  # Auth hooks (AuthProvider, useAuth)
  integrations-openai-ai-server/  # OpenAI server integration
  integrations-openai-ai-react/   # OpenAI React integration
```

### Frontend Pages

- `/` — Home with 3-step gift finder (recipient → vibe → budget → AI recommendations with Etsy links)
- `/calendar` — Gifting calendar with event tracking (requires sign-in)
- `/card-generator` — AI digital card generator using gpt-image-1
- `/surprise` — Surprise-Safe anonymous preference links (requires sign-in)
- `/surprise/:token` — Fill-in page for recipients (public)

### API Routes

- `GET /api/healthz` — Health check
- `GET /api/auth/user` — Current user info
- `GET /api/login` — OIDC login redirect
- `GET /api/callback` — OIDC callback
- `GET /api/logout` — OIDC logout
- `POST /api/gifts/recommend` — AI gift recommendations
- `POST /api/cards/generate` — AI card image generation (gpt-image-1)
- `GET /api/calendar/events` — Get calendar events
- `POST /api/calendar/events` — Create calendar event
- `DELETE /api/calendar/events/:id` — Delete calendar event
- `GET /api/surprise/links` — Get user's surprise links
- `POST /api/surprise/links` — Create surprise link
- `GET /api/surprise/links/:token` — Get link by token
- `POST /api/surprise/links/:token` — Submit preferences
- `POST /api/surprise/links/:token/recommend` — AI recommendations from answers

### Database Schema (PostgreSQL + Drizzle)

- `calendar_events` — User gifting calendar events
- `surprise_links` — Anonymous preference collection links (token, answers jsonb)
- `users` — Auth user records
- `sessions` — Auth session storage

## AI Models

- **Gift recommendations**: `gpt-5.2` (chat completions, JSON mode) — maps to 200+ persona types
- **Card generation**: `gpt-image-1` (image generation) — returns base64 PNG URL
- All via Replit AI Integrations (no API key from user)

## Auth

- Replit OIDC (openid-client) with PKCE
- Sessions stored in PostgreSQL via `sessions` table
- `AuthProvider` context wraps the whole app
- `useAuth()` hook provides `{ user, isAuthenticated, isLoading, login, logout }`
- `AuthGate` component gates Calendar and SurpriseLink pages
- Login/logout in Navbar — shows user avatar + name when signed in
- Do NOT use "Replit" or "Replit Auth" in user-facing UI text

## Design

- Soft pink/beige/white palette with `hsl(350, 65%, 70%)` primary
- Mobile-first responsive layout
- Framer Motion animations throughout
- Floating glassmorphism navbar with rounded pill nav items

## Development

```bash
pnpm install              # Install all packages
pnpm --filter @workspace/db run push  # Push DB schema changes
pnpm --filter @workspace/api-spec run codegen  # Regenerate API client
```

After updating OpenAPI spec, always run codegen to regenerate the client hooks and Zod schemas.

## Key Libraries

- `wouter` for client-side routing
- `@tanstack/react-query` for data fetching
- `framer-motion` for animations
- `drizzle-orm` + `pg` for database
- `openid-client` for OIDC auth
- `orval` for OpenAPI codegen
