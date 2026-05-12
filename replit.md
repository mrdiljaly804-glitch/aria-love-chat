# Nexus.ai — AI Chatbot

A modern dark AI chatbot with a ChatGPT-style interface, glassmorphism design, and real-time streaming responses powered by OpenAI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/ai-chat run dev` — run the frontend (port 25374)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — auto-set by Replit AI Integrations

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS, framer-motion, shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI via Replit AI Integrations (gpt-5.4, streaming SSE)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle schema (conversations, messages tables)
- `artifacts/api-server/src/routes/openai/` — Chat conversation and streaming routes
- `artifacts/ai-chat/src/pages/chat.tsx` — Main chat page component
- `artifacts/ai-chat/src/hooks/use-chat-stream.ts` — SSE streaming hook
- `lib/integrations-openai-ai-server/` — OpenAI server client
- `lib/integrations-openai-ai-react/` — OpenAI React hooks

## Architecture decisions

- SSE streaming for chat: standard fetch + ReadableStream, not EventSource (which only supports GET)
- Conversations stored in PostgreSQL with full message history for multi-turn context
- Auto-title: conversation title updates from first user message content (up to 60 chars)
- Glassmorphism UI: forced dark mode permanently on the html element
- Backend validates all inputs with Zod schemas generated from OpenAPI spec

## Product

A dark-mode AI chatbot that lets users create multiple conversation threads, send messages with real-time streaming responses from GPT, and manage their chat history. Features glassmorphism design, smooth framer-motion animations, mobile-responsive sidebar, suggested prompts, and typing indicators.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- SSE endpoints are not typed by Orval — consume with raw `fetch` + `ReadableStream`
- AI_INTEGRATIONS_OPENAI_API_KEY is a dummy string for SDK compatibility — works when BASE_URL is also set
- pnpm install must be run before codegen if new lib packages were added

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
