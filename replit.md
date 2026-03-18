# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies. This project is **Gift Logic** — an AI-powered gifting web app.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite (react-vite artifact)
- **AI**: Replit AI Integrations for OpenAI (no API key needed)
- **UI**: Tailwind CSS + Shadcn UI, soft pink/beige/white palette

## Gift Logic Features

1. **3-Step Onboarding**: Who → Vibe/Occasion → Budget → AI Recommendations
2. **AI Gift Recommendations**: GPT-5.2 maps inputs to 200+ personas, returns 3-5 Etsy-linked gifts
3. **Surprise-Safe Links**: Anonymous preference link sent to recipient; stores answers in DB
4. **AI Card Generator**: gpt-image-1 generates custom digital card images
5. **Gifting Calendar**: Save upcoming events, auto-computes 14-day reminder dates
6. **Affiliate Bridge**: All gift suggestions link to Etsy search results

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (gifts, cards, calendar, surprise, openai-image)
│   └── gift-logic/         # React + Vite frontend (previewPath: /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   │   └── src/schema/
│   │       ├── calendar_events.ts   # Gifting calendar table
│   │       └── surprise_links.ts    # Surprise preference links table
│   ├── integrations-openai-ai-server/  # OpenAI server-side client
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## API Routes

- `POST /api/gifts/recommend` — AI gift recommendations
- `POST /api/cards/generate` — AI digital card image generation
- `GET /api/calendar/events?sessionId=X` — List calendar events
- `POST /api/calendar/events` — Create calendar event
- `DELETE /api/calendar/events/:id` — Delete calendar event
- `POST /api/surprise/links` — Create surprise preference link
- `GET /api/surprise/links/:token` — Get surprise link data
- `POST /api/surprise/links/:token` — Submit surprise preferences
- `POST /api/openai/generate-image` — Raw image generation

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit OpenAI proxy URL (auto-set)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit OpenAI key (auto-set)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
