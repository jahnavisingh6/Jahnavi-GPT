# Jahnavi GPT

Standalone RAG app for a public "Ask about Jahnavi" experience powered by NVIDIA-hosted models and Supabase.

## What it includes

- public chat experience
- public knowledge map
- secret admin page for editing knowledge entries
- admin conversation history
- Supabase-backed retrieval with `pgvector`
- NVIDIA-hosted chat and embedding calls through an OpenAI-compatible API

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase
- NVIDIA API Catalog

## Local setup

1. Open the precreated `.env.local` and fill your secrets.
2. Create a Supabase project.
3. Run `supabase/schema.sql` in the SQL editor.
4. Add your NVIDIA API key from `build.nvidia.com`.
5. Run `npm run check:setup`.
6. Install dependencies with `npm install`.
7. Start the app with `npm run dev`.

## First data strategy

Seed the assistant with several small public entries instead of one giant profile note.

- `Bio` for your short intro
- `Resume` for your career snapshot
- `Projects` with one entry per project
- `Skills` for strengths and tools
- `Hobbies` for personality and interests
- `Preferences` for collaboration style
- `FAQ` for common public questions

The admin page now includes starter templates you can load into the form and customize.

## Environment variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
NVIDIA_API_KEY=
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_CHAT_MODEL=meta/llama-4-maverick-17b-128e-instruct
NVIDIA_EMBED_MODEL=nvidia/nv-embed-v1
ADMIN_SECRET=
DAILY_MESSAGE_LIMIT=100
```

## Supabase schema

Run [`supabase/schema.sql`](./supabase/schema.sql) to create:

- `knowledge_entries`
- `knowledge_chunks`
- `chat_sessions`
- `chat_threads`
- `chat_messages`
- `chat_session_overview` view for visitor/session grouping
- `match_knowledge_chunks(...)` RPC for retrieval

## Notes

- `nvidia/nv-embed-v1` is currently listed by NVIDIA as non-commercial use only, so swap the embedding model before a real public launch if needed.
- `nvidia/nv-embed-v1` returns 4096-dimensional vectors. This prototype stores them directly and uses exact similarity search in Postgres instead of an `ivfflat` index, since pgvector only supports `ivfflat` indexing on `vector` columns up to 2000 dimensions.
- The app uses a lightweight cookie-gated admin mode for v1 instead of full auth.
