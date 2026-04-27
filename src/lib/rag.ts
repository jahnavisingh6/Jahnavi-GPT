import { randomUUID } from "node:crypto";
import {
  FALLBACK_ANSWER,
  GREETING_ANSWER,
  MAX_CONTEXT_CHUNKS,
  MIN_RETRIEVAL_SIMILARITY,
} from "@/lib/constants";
import { getDailyMessageLimit } from "@/lib/config";
import { chunkText } from "@/lib/chunk";
import { embedTexts, generateGroundedAnswer } from "@/lib/nvidia";
import { getSupabaseAdmin } from "@/lib/supabase";
import type {
  ChatMessageRecord,
  ChatSessionRecord,
  ChatThreadRecord,
  ChunkMatch,
  ConversationBundle,
  ConversationSessionGroup,
  KnowledgeImportInput,
  KnowledgeImportResult,
  KnowledgeEntryRecord,
  KnowledgeInput,
  KnowledgeMapGroup,
  SourceLabel,
  ChatUsageStatus,
} from "@/lib/types";

function toVectorLiteral(embedding: number[]) {
  return `[${embedding.map((value) => Number(value).toString()).join(",")}]`;
}

function toTokenEstimate(text: string) {
  return Math.ceil(text.length / 4);
}

function toThreadTitle(message: string) {
  return message.length <= 72 ? message : `${message.slice(0, 69)}...`;
}

function toVisitorLabel(sessionId: string) {
  return `Visitor ${sessionId.slice(0, 8)}`;
}

function dedupeSources(matches: ChunkMatch[]) {
  const sourceMap = new Map<string, SourceLabel>();

  for (const match of matches) {
    if (!sourceMap.has(match.entry_id)) {
      sourceMap.set(match.entry_id, {
        entryId: match.entry_id,
        category: match.category,
        title: match.title,
        similarity: Number(match.similarity.toFixed(3)),
      });
    }
  }

  return [...sourceMap.values()];
}

function isGreetingMessage(message: string) {
  const normalized = message
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return /^(hi+|hello+|hey+|heyy+|yo)( there| jahnavi bot| bot)?$/.test(
    normalized,
  ) || /^good (morning|afternoon|evening)$/.test(normalized);
}

function normalizeQuestionText(question: string) {
  return question.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
}

function getQuestionCategoryPriority(question: string) {
  const normalized = normalizeQuestionText(question);

  if (/\b(project|projects|built|build|building|portfolio|app|apps)\b/.test(normalized)) {
    return ["Projects", "Resume", "FAQ"];
  }

  if (
    /\b(collaborat|work with|working with|team|teams|communication|communicate|style|environment)\b/.test(
      normalized,
    )
  ) {
    return ["Preferences", "Skills", "FAQ", "Resume"];
  }

  if (
    /\b(interest|interests|hobb|outside work|free time|like|likes|favorite|favorites|rn|currently|right now)\b/.test(
      normalized,
    )
  ) {
    return ["Hobbies", "Bio", "FAQ"];
  }

  if (/\b(introduce|intro|who is|about|describe|background)\b/.test(normalized)) {
    return ["Bio", "Resume", "FAQ", "Hobbies"];
  }

  return [];
}

function isStandaloneQuestion(question: string) {
  const normalized = normalizeQuestionText(question).trim();

  if (
    /\b(jahnavi|project|projects|collaborat|interest|interests|hobb|introduce|background|skills|resume|favorite|favorites)\b/.test(
      normalized,
    )
  ) {
    return true;
  }

  if (/^(what|who|how|why|where|when|tell|describe|list|give)\b/.test(normalized)) {
    return true;
  }

  return false;
}

function normalizeImportedTitle(text: string, fallback: string) {
  const cleaned = text
    .replace(/^#+\s*/, "")
    .replace(/:$/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return fallback;
  }

  return cleaned.length <= 120 ? cleaned : `${cleaned.slice(0, 117)}...`;
}

function inferImportedCategory(heading: string, fallback: string) {
  const normalized = heading.toLowerCase();

  if (normalized.includes("bio") || normalized.includes("about")) {
    return "Bio";
  }

  if (
    normalized.includes("resume") ||
    normalized.includes("career") ||
    normalized.includes("experience")
  ) {
    return "Resume";
  }

  if (normalized.includes("project") || normalized.includes("build")) {
    return "Projects";
  }

  if (normalized.includes("skill") || normalized.includes("strength")) {
    return "Skills";
  }

  if (
    normalized.includes("hobby") ||
    normalized.includes("interest") ||
    normalized.includes("outside work")
  ) {
    return "Hobbies";
  }

  if (
    normalized.includes("preference") ||
    normalized.includes("work style") ||
    normalized.includes("collaboration")
  ) {
    return "Preferences";
  }

  if (normalized.includes("faq") || normalized.includes("question")) {
    return "FAQ";
  }

  return fallback;
}

function buildImportedEntries(input: KnowledgeImportInput) {
  const normalizedBody = input.body.replace(/\r\n/g, "\n").trim();
  const headingRegex =
    /^(#{1,3}\s+.+|(?:Bio|Resume|Projects?|Skills?|Hobbies|Preferences|FAQ)\s*:)\s*$/gim;
  const matches = [...normalizedBody.matchAll(headingRegex)];

  if (matches.length < 2) {
    return [
      {
        category: input.defaultCategory,
        title: normalizeImportedTitle(input.title, "Imported profile"),
        body: normalizedBody,
        isPublic: input.isPublic,
      },
    ] as KnowledgeInput[];
  }

  const sections: KnowledgeInput[] = [];

  for (const [index, match] of matches.entries()) {
    const heading = match[0] ?? "";
    const sectionStart = (match.index ?? 0) + heading.length;
    const nextStart =
      index + 1 < matches.length
        ? (matches[index + 1].index ?? normalizedBody.length)
        : normalizedBody.length;
    const sectionBody = normalizedBody.slice(sectionStart, nextStart).trim();

    if (sectionBody.length < 20) {
      continue;
    }

    const cleanHeading = normalizeImportedTitle(heading, input.title);
    const category = inferImportedCategory(cleanHeading, input.defaultCategory);
    const title =
      cleanHeading.toLowerCase() === category.toLowerCase()
        ? normalizeImportedTitle(`${input.title} · ${category}`, category)
        : cleanHeading;

    sections.push({
      category,
      title,
      body: sectionBody,
      isPublic: input.isPublic,
    });
  }

  return sections.length
    ? sections
    : [
        {
          category: input.defaultCategory,
          title: normalizeImportedTitle(input.title, "Imported profile"),
          body: normalizedBody,
          isPublic: input.isPublic,
        },
      ];
}

export async function listKnowledgeEntries() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as KnowledgeEntryRecord[];
}

export async function saveKnowledgeEntry(input: KnowledgeInput, entryId?: string) {
  const chunks = chunkText(input.body);

  if (!chunks.length) {
    throw new Error("This entry is empty after chunking.");
  }

  const embeddings = await embedTexts(chunks, "passage");

  if (
    embeddings.length !== chunks.length ||
    embeddings.some((embedding) => !embedding.length)
  ) {
    throw new Error("Embedding count did not match the generated chunks.");
  }

  const supabase = getSupabaseAdmin();
  const id = entryId ?? randomUUID();
  const timestamp = new Date().toISOString();

  const { data: entry, error: entryError } = await supabase
    .from("knowledge_entries")
    .upsert(
      [
        {
          id,
          category: input.category,
          title: input.title,
          body: input.body,
          is_public: input.isPublic,
          updated_at: timestamp,
        },
      ],
      { onConflict: "id" },
    )
    .select("*")
    .single();

  if (entryError) {
    throw new Error(entryError.message);
  }

  const { error: deleteError } = await supabase
    .from("knowledge_chunks")
    .delete()
    .eq("entry_id", id);

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  const { error: chunkError } = await supabase.from("knowledge_chunks").insert(
    chunks.map((content, index) => ({
      entry_id: id,
      chunk_index: index,
      content,
      embedding: toVectorLiteral(embeddings[index] ?? []),
      token_estimate: toTokenEstimate(content),
    })),
  );

  if (chunkError) {
    throw new Error(chunkError.message);
  }

  return entry as KnowledgeEntryRecord;
}

export async function importKnowledgeEntries(
  input: KnowledgeImportInput,
): Promise<KnowledgeImportResult> {
  const importedEntries = buildImportedEntries(input);
  const createdEntries: KnowledgeEntryRecord[] = [];

  for (const entry of importedEntries) {
    createdEntries.push(await saveKnowledgeEntry(entry));
  }

  return { createdEntries };
}

export async function deleteKnowledgeEntry(entryId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("knowledge_entries")
    .delete()
    .eq("id", entryId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function getPublicKnowledgeMap() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("id, category, title, updated_at")
    .eq("is_public", true)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const groups = new Map<string, KnowledgeMapGroup>();

  for (const entry of data ?? []) {
    const category = String(entry.category);
    const existing = groups.get(category);

    if (!existing) {
      groups.set(category, {
        category,
        count: 1,
        exampleTitles: [String(entry.title)].slice(0, 3),
        updatedAt: entry.updated_at ? String(entry.updated_at) : null,
      });
      continue;
    }

    existing.count += 1;
    if (existing.exampleTitles.length < 3) {
      existing.exampleTitles.push(String(entry.title));
    }
  }

  return [...groups.values()].sort((left, right) =>
    left.category.localeCompare(right.category),
  );
}

async function retrieveRelevantChunks(question: string) {
  const categoryPriority = getQuestionCategoryPriority(question);
  const categoryMatches = categoryPriority[0]
    ? await retrieveCategoryEntryContexts(categoryPriority[0])
    : [];
  const [queryEmbedding] = await embedTexts([question], "query");

  if (!queryEmbedding?.length) {
    return categoryMatches;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("match_knowledge_chunks", {
    query_embedding: toVectorLiteral(queryEmbedding),
    match_count: MAX_CONTEXT_CHUNKS,
  });

  if (error) {
    throw new Error(error.message);
  }

  const matches = ((data ?? []) as ChunkMatch[]).filter(
    (match) => match.similarity >= MIN_RETRIEVAL_SIMILARITY,
  );

  if (!categoryPriority.length) {
    return matches;
  }

  const sortedMatches = matches.sort((left, right) => {
    const leftIndex = categoryPriority.indexOf(left.category);
    const rightIndex = categoryPriority.indexOf(right.category);
    const leftRank = leftIndex === -1 ? categoryPriority.length : leftIndex;
    const rightRank = rightIndex === -1 ? categoryPriority.length : rightIndex;

    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }

    return right.similarity - left.similarity;
  });
  const categoryEntryIds = new Set(categoryMatches.map((match) => match.entry_id));
  const nonDuplicateMatches = sortedMatches.filter(
    (match) => !categoryEntryIds.has(match.entry_id),
  );

  return [...categoryMatches, ...nonDuplicateMatches].slice(0, 12);
}

async function retrieveCategoryEntryContexts(category: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("id, category, title, body")
    .eq("is_public", true)
    .eq("category", category)
    .order("updated_at", { ascending: false })
    .limit(12);

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as KnowledgeEntryRecord[]).map((entry) => ({
    id: entry.id,
    entry_id: entry.id,
    category: entry.category,
    title: entry.title,
    content: entry.body,
    chunk_index: 0,
    similarity: 1,
  })) satisfies ChunkMatch[];
}

async function countRecentUserMessages(sessionId: string) {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId)
    .eq("role", "user")
    .gte("created_at", since);

  if (error) {
    throw new Error(error.message);
  }

  return count ?? 0;
}

async function getOldestRecentUserMessageAt(sessionId: string) {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("chat_messages")
    .select("created_at")
    .eq("session_id", sessionId)
    .eq("role", "user")
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data?.created_at ? String(data.created_at) : null;
}

export async function getSessionUsageStatus(
  sessionId: string,
): Promise<ChatUsageStatus> {
  const [used, oldestRecentAt] = await Promise.all([
    countRecentUserMessages(sessionId),
    getOldestRecentUserMessageAt(sessionId),
  ]);
  const limit = getDailyMessageLimit();

  return {
    used,
    limit,
    remaining: Math.max(limit - used, 0),
    resetsAt: oldestRecentAt
      ? new Date(
          new Date(oldestRecentAt).getTime() + 24 * 60 * 60 * 1000,
        ).toISOString()
      : null,
  };
}

export async function assertSessionWithinLimit(sessionId: string) {
  const count = await countRecentUserMessages(sessionId);
  return count < getDailyMessageLimit();
}

async function upsertChatSession(sessionId: string) {
  const supabase = getSupabaseAdmin();
  const timestamp = new Date().toISOString();

  const { error: insertError } = await supabase
    .from("chat_sessions")
    .upsert(
      [
        {
          session_id: sessionId,
          visitor_label: toVisitorLabel(sessionId),
          first_seen_at: timestamp,
          last_seen_at: timestamp,
        },
      ],
      {
        onConflict: "session_id",
        ignoreDuplicates: true,
      },
    );

  if (insertError) {
    throw new Error(insertError.message);
  }

  const { error: updateError } = await supabase
    .from("chat_sessions")
    .update({ last_seen_at: timestamp })
    .eq("session_id", sessionId);

  if (updateError) {
    throw new Error(updateError.message);
  }
}

async function getOrCreateThread(sessionId: string, threadId: string | null, seed: string) {
  const supabase = getSupabaseAdmin();

  if (threadId) {
    const { data: existing, error: existingError } = await supabase
      .from("chat_threads")
      .select("*")
      .eq("id", threadId)
      .eq("session_id", sessionId)
      .maybeSingle();

    if (existingError) {
      throw new Error(existingError.message);
    }

    if (existing) {
      const { error: updateError } = await supabase
        .from("chat_threads")
        .update({ last_question_at: new Date().toISOString() })
        .eq("id", threadId);

      if (updateError) {
        throw new Error(updateError.message);
      }

      return existing as ChatThreadRecord;
    }
  }

  const { data, error } = await supabase
    .from("chat_threads")
    .insert([
      {
        session_id: sessionId,
        title: toThreadTitle(seed),
        last_question_at: new Date().toISOString(),
      },
    ])
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as ChatThreadRecord;
}

async function listPromptHistory(threadId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: false })
    .limit(6);

  if (error) {
    throw new Error(error.message);
  }

  return [...((data ?? []) as Array<{ role: "user" | "assistant"; content: string }>)]
    .reverse();
}

async function insertChatMessage({
  threadId,
  sessionId,
  role,
  content,
  sources = [],
  isFallback = false,
}: {
  threadId: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceLabel[];
  isFallback?: boolean;
}) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("chat_messages")
    .insert([
      {
        thread_id: threadId,
        session_id: sessionId,
        role,
        content,
        sources,
        is_fallback: isFallback,
      },
    ])
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as ChatMessageRecord;
}

export async function createChatReply({
  sessionId,
  message,
  threadId,
}: {
  sessionId: string;
  message: string;
  threadId: string | null;
}) {
  await upsertChatSession(sessionId);

  const allowed = await assertSessionWithinLimit(sessionId);

  if (!allowed) {
    throw new Error("You have reached the daily question limit for Jahnavi Bot.");
  }

  const thread = await getOrCreateThread(sessionId, threadId, message);
  await insertChatMessage({
    threadId: thread.id,
    sessionId,
    role: "user",
    content: message,
  });

  if (isGreetingMessage(message)) {
    await insertChatMessage({
      threadId: thread.id,
      sessionId,
      role: "assistant",
      content: GREETING_ANSWER,
      sources: [],
      isFallback: false,
    });

    return {
      threadId: thread.id,
      answer: GREETING_ANSWER,
      sources: [],
      usage: await getSessionUsageStatus(sessionId),
    };
  }

  const matches = await retrieveRelevantChunks(message);
  const sources = dedupeSources(matches);
  const promptHistory = await listPromptHistory(thread.id);
  const historyWithoutLatestQuestion =
    !isStandaloneQuestion(message) && promptHistory[promptHistory.length - 1]?.role === "user"
      ? promptHistory.slice(0, -1)
      : [];

  let answer = FALLBACK_ANSWER;
  let isFallback = true;

  try {
    answer = await generateGroundedAnswer({
      question: message,
      history: historyWithoutLatestQuestion,
      contextBlocks: matches.map((match) => ({
        category: match.category,
        title: match.title,
        content: match.content,
      })),
    });
    isFallback = answer === FALLBACK_ANSWER;
  } catch {
    answer =
      "I hit a temporary problem while generating a response. Please try again in a moment.";
    isFallback = true;
  }

  await insertChatMessage({
    threadId: thread.id,
    sessionId,
    role: "assistant",
    content: answer,
    sources: isFallback ? [] : sources,
    isFallback,
  });

  return {
    threadId: thread.id,
    answer,
    sources: isFallback ? [] : sources,
    usage: await getSessionUsageStatus(sessionId),
  };
}

export async function listConversationBundles(limit = 20) {
  const supabase = getSupabaseAdmin();
  const { data: threads, error: threadError } = await supabase
    .from("chat_threads")
    .select("*")
    .order("last_question_at", { ascending: false })
    .limit(limit);

  if (threadError) {
    throw new Error(threadError.message);
  }

  const typedThreads = (threads ?? []) as ChatThreadRecord[];

  if (!typedThreads.length) {
    return [] as ConversationBundle[];
  }

  const { data: messages, error: messageError } = await supabase
    .from("chat_messages")
    .select("*")
    .in(
      "thread_id",
      typedThreads.map((thread) => thread.id),
    )
    .order("created_at", { ascending: true });

  if (messageError) {
    throw new Error(messageError.message);
  }

  const groupedMessages = new Map<string, ChatMessageRecord[]>();

  for (const message of (messages ?? []) as ChatMessageRecord[]) {
    const bucket = groupedMessages.get(message.thread_id) ?? [];
    bucket.push({
      ...message,
      sources: Array.isArray(message.sources) ? message.sources : [],
    });
    groupedMessages.set(message.thread_id, bucket);
  }

  return typedThreads.map((thread) => ({
    thread,
    messages: groupedMessages.get(thread.id) ?? [],
  }));
}

export async function listConversationSessionGroups(
  limit = 20,
): Promise<ConversationSessionGroup[]> {
  const supabase = getSupabaseAdmin();
  const { data: sessions, error: sessionError } = await supabase
    .from("chat_sessions")
    .select("*")
    .order("last_seen_at", { ascending: false })
    .limit(limit);

  if (sessionError) {
    throw new Error(sessionError.message);
  }

  const typedSessions = (sessions ?? []) as ChatSessionRecord[];

  if (!typedSessions.length) {
    return [];
  }

  const sessionIds = typedSessions.map((session) => session.session_id);
  const { data: threads, error: threadError } = await supabase
    .from("chat_threads")
    .select("*")
    .in("session_id", sessionIds)
    .order("last_question_at", { ascending: false });

  if (threadError) {
    throw new Error(threadError.message);
  }

  const typedThreads = (threads ?? []) as ChatThreadRecord[];
  const threadIds = typedThreads.map((thread) => thread.id);
  let typedMessages: ChatMessageRecord[] = [];

  if (threadIds.length) {
    const { data: messages, error: messageError } = await supabase
      .from("chat_messages")
      .select("*")
      .in("thread_id", threadIds)
      .order("created_at", { ascending: true });

    if (messageError) {
      throw new Error(messageError.message);
    }

    typedMessages = (messages ?? []) as ChatMessageRecord[];
  }

  const groupedMessages = new Map<string, ChatMessageRecord[]>();

  for (const message of typedMessages) {
    const bucket = groupedMessages.get(message.thread_id) ?? [];
    bucket.push({
      ...message,
      sources: Array.isArray(message.sources) ? message.sources : [],
    });
    groupedMessages.set(message.thread_id, bucket);
  }

  const groupedBundles = new Map<string, ConversationBundle[]>();

  for (const thread of typedThreads) {
    const bucket = groupedBundles.get(thread.session_id) ?? [];
    bucket.push({
      thread,
      messages: groupedMessages.get(thread.id) ?? [],
    });
    groupedBundles.set(thread.session_id, bucket);
  }

  return typedSessions.map((session) => ({
    session,
    bundles: groupedBundles.get(session.session_id) ?? [],
  }));
}
