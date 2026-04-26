export const KNOWLEDGE_CATEGORIES = [
  "Bio",
  "Resume",
  "Projects",
  "Skills",
  "Hobbies",
  "Preferences",
  "FAQ",
] as const;

export const SAMPLE_QUESTIONS = [
  "What kind of projects has Jahnavi built?",
  "How would you introduce Jahnavi in a friendly way?",
  "What are Jahnavi's interests outside of work?",
  "What should I know before collaborating with Jahnavi?",
] as const;

export const FALLBACK_ANSWER =
  "I do not have that in my notes yet! Let me check with Jahnavi so she can update me or add that detail soon :)";

export const GREETING_ANSWER =
  "Hi!! What would you like to know about Jahnavi today?";

export const ADMIN_COOKIE_NAME = "jahnavi_gpt_admin";
export const SESSION_COOKIE_NAME = "jahnavi_gpt_session";
export const MAX_CONTEXT_CHUNKS = 8;
export const MIN_RETRIEVAL_SIMILARITY = 0.2;
export const DEFAULT_DAILY_MESSAGE_LIMIT = 100;
