export type KnowledgeEntryRecord = {
  id: string;
  category: string;
  title: string;
  body: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type KnowledgeMapGroup = {
  category: string;
  count: number;
  exampleTitles: string[];
  updatedAt: string | null;
};

export type SourceLabel = {
  entryId: string;
  category: string;
  title: string;
  similarity?: number;
};

export type ChunkMatch = {
  id: string;
  entry_id: string;
  category: string;
  title: string;
  content: string;
  chunk_index: number;
  similarity: number;
};

export type ChatRole = "user" | "assistant";

export type ChatMessageRecord = {
  id: string;
  thread_id: string;
  session_id: string;
  role: ChatRole;
  content: string;
  sources: SourceLabel[];
  is_fallback: boolean;
  created_at: string;
};

export type ChatThreadRecord = {
  id: string;
  session_id: string;
  title: string | null;
  created_at: string;
  last_question_at: string;
};

export type ChatSessionRecord = {
  session_id: string;
  visitor_label: string;
  first_seen_at: string;
  last_seen_at: string;
};

export type ConversationBundle = {
  thread: ChatThreadRecord;
  messages: ChatMessageRecord[];
};

export type ConversationSessionGroup = {
  session: ChatSessionRecord;
  bundles: ConversationBundle[];
};

export type KnowledgeInput = {
  category: string;
  title: string;
  body: string;
  isPublic: boolean;
};

export type KnowledgeImportInput = {
  title: string;
  body: string;
  defaultCategory: string;
  isPublic: boolean;
};

export type ChatRequestInput = {
  message: string;
  threadId: string | null;
};

export type ChatUsageStatus = {
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string | null;
};

export type ChatApiResponse = {
  threadId: string;
  answer: string;
  sources: SourceLabel[];
  usage: ChatUsageStatus;
};

export type KnowledgeImportResult = {
  createdEntries: KnowledgeEntryRecord[];
};
