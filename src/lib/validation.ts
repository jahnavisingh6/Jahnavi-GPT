import {
  KNOWLEDGE_CATEGORIES,
} from "@/lib/constants";
import type {
  ChatRequestInput,
  KnowledgeImportInput,
  KnowledgeInput,
} from "@/lib/types";

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function parseKnowledgeInput(payload: unknown): KnowledgeInput {
  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const category = readString(record.category);
  const title = readString(record.title);
  const body = readString(record.body);
  const isPublic = Boolean(record.isPublic);

  if (!KNOWLEDGE_CATEGORIES.includes(category as (typeof KNOWLEDGE_CATEGORIES)[number])) {
    throw new Error("Choose a valid knowledge category.");
  }

  if (title.length < 3 || title.length > 120) {
    throw new Error("Title must be between 3 and 120 characters.");
  }

  if (body.length < 20) {
    throw new Error("Body should be at least 20 characters so retrieval has enough context.");
  }

  return {
    category,
    title,
    body,
    isPublic,
  };
}

export function parseChatInput(payload: unknown): ChatRequestInput {
  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const message = readString(record.message);
  const rawThreadId = readString(record.threadId);

  if (message.length < 2) {
    throw new Error("Please enter a longer question.");
  }

  if (message.length > 1200) {
    throw new Error("Questions must stay under 1200 characters.");
  }

  return {
    message,
    threadId: rawThreadId || null,
  };
}

export function parseKnowledgeImportInput(payload: unknown): KnowledgeImportInput {
  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const title = readString(record.title);
  const body = readString(record.body);
  const defaultCategory = readString(record.defaultCategory);
  const isPublic = Boolean(record.isPublic);

  if (title.length < 3 || title.length > 120) {
    throw new Error("Import title must be between 3 and 120 characters.");
  }

  if (
    !KNOWLEDGE_CATEGORIES.includes(
      defaultCategory as (typeof KNOWLEDGE_CATEGORIES)[number],
    )
  ) {
    throw new Error("Choose a valid default category.");
  }

  if (body.length < 40) {
    throw new Error(
      "Paste a little more information so the importer has something useful to work with.",
    );
  }

  return {
    title,
    body,
    defaultCategory,
    isPublic,
  };
}

export function parseAdminSecretInput(payload: unknown) {
  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const secret = readString(record.secret);

  if (!secret) {
    throw new Error("Enter the admin secret.");
  }

  return { secret };
}
