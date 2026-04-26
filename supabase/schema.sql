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

create table if not exists public.chat_sessions (
  session_id text primary key,
  visitor_label text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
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

create index if not exists chat_sessions_last_seen_idx
  on public.chat_sessions (last_seen_at desc);

create index if not exists chat_messages_session_idx
  on public.chat_messages (session_id, created_at desc);

create index if not exists chat_messages_thread_idx
  on public.chat_messages (thread_id, created_at asc);

insert into public.chat_sessions (
  session_id,
  visitor_label,
  first_seen_at,
  last_seen_at
)
select
  seen.session_id,
  'Visitor ' || substring(seen.session_id from 1 for 8),
  min(seen.first_seen_at),
  max(seen.last_seen_at)
from (
  select
    session_id,
    created_at as first_seen_at,
    last_question_at as last_seen_at
  from public.chat_threads
  union all
  select
    session_id,
    created_at as first_seen_at,
    created_at as last_seen_at
  from public.chat_messages
) as seen
where seen.session_id is not null and seen.session_id <> ''
group by seen.session_id
on conflict (session_id) do update
set
  first_seen_at = least(
    public.chat_sessions.first_seen_at,
    excluded.first_seen_at
  ),
  last_seen_at = greatest(
    public.chat_sessions.last_seen_at,
    excluded.last_seen_at
  );

drop view if exists public.chat_session_overview;

create view public.chat_session_overview as
select
  sessions.session_id,
  sessions.visitor_label,
  sessions.first_seen_at,
  greatest(
    sessions.last_seen_at,
    coalesce(max(threads.last_question_at), sessions.last_seen_at),
    coalesce(max(messages.created_at), sessions.last_seen_at)
  ) as latest_activity_at,
  count(distinct threads.id)::integer as conversation_count,
  count(messages.id)::integer as message_count,
  (
    select latest_threads.title
    from public.chat_threads as latest_threads
    where latest_threads.session_id = sessions.session_id
    order by latest_threads.last_question_at desc
    limit 1
  ) as latest_conversation_title
from public.chat_sessions as sessions
left join public.chat_threads as threads
  on threads.session_id = sessions.session_id
left join public.chat_messages as messages
  on messages.thread_id = threads.id
group by
  sessions.session_id,
  sessions.visitor_label,
  sessions.first_seen_at,
  sessions.last_seen_at;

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
