create extension if not exists pgcrypto;
create extension if not exists vector;

create table if not exists public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  title text not null,
  body text not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid references public.knowledge_entries(id) on delete cascade not null,
  chunk_index integer not null,
  content text not null,
  embedding vector(4096) not null,
  token_estimate integer not null default 0,
  created_at timestamptz not null default now(),
  unique (entry_id, chunk_index)
);

create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  title text,
  created_at timestamptz not null default now(),
  last_question_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid references public.chat_threads(id) on delete cascade not null,
  session_id text not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb not null default '[]'::jsonb,
  is_fallback boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists knowledge_entries_public_category_idx
  on public.knowledge_entries (is_public, category, updated_at desc);

create index if not exists knowledge_chunks_entry_idx
  on public.knowledge_chunks (entry_id, chunk_index);

-- NVIDIA's nv-embed-v1 returns 4096-dimensional vectors.
-- pgvector supports storing that size in `vector`, but ivfflat indexes on `vector`
-- are limited to 2000 dimensions. For this prototype we use exact search, which is
-- fine for a small personal knowledge base.

create index if not exists chat_threads_session_idx
  on public.chat_threads (session_id, last_question_at desc);

create index if not exists chat_messages_session_idx
  on public.chat_messages (session_id, created_at desc);

create index if not exists chat_messages_thread_idx
  on public.chat_messages (thread_id, created_at asc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists knowledge_entries_set_updated_at on public.knowledge_entries;

create trigger knowledge_entries_set_updated_at
before update on public.knowledge_entries
for each row
execute function public.set_updated_at();

drop function if exists public.match_knowledge_chunks(text, integer);

create or replace function public.match_knowledge_chunks(
  query_embedding text,
  match_count integer default 5
)
returns table (
  id uuid,
  entry_id uuid,
  category text,
  title text,
  content text,
  chunk_index integer,
  similarity double precision
)
language sql
stable
as $$
  select
    chunks.id,
    chunks.entry_id,
    entries.category,
    entries.title,
    chunks.content,
    chunks.chunk_index,
    1 - (chunks.embedding <=> query_embedding::vector(4096)) as similarity
  from public.knowledge_chunks as chunks
  inner join public.knowledge_entries as entries
    on entries.id = chunks.entry_id
  where entries.is_public = true
  order by chunks.embedding <=> query_embedding::vector(4096)
  limit greatest(match_count, 1);
$$;
