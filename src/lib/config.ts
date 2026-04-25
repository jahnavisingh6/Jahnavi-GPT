import { DEFAULT_DAILY_MESSAGE_LIMIT } from "@/lib/constants";

function getEnvNumber(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function hasSupabaseServerEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function hasNvidiaEnv() {
  return Boolean(process.env.NVIDIA_API_KEY);
}

export function hasAdminSecret() {
  return Boolean(process.env.ADMIN_SECRET);
}

export function getDailyMessageLimit() {
  return getEnvNumber(
    process.env.DAILY_MESSAGE_LIMIT,
    DEFAULT_DAILY_MESSAGE_LIMIT,
  );
}

export function requireSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return { url, serviceRoleKey };
}

export function requireNvidiaEnv() {
  const apiKey = process.env.NVIDIA_API_KEY;

  if (!apiKey) {
    throw new Error("Missing NVIDIA_API_KEY.");
  }

  return {
    apiKey,
    baseUrl: process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1",
    chatModel:
      process.env.NVIDIA_CHAT_MODEL ??
      "meta/llama-4-maverick-17b-128e-instruct",
    embedModel: process.env.NVIDIA_EMBED_MODEL ?? "nvidia/nv-embed-v1",
  };
}

export function requireAdminSecret() {
  const secret = process.env.ADMIN_SECRET;

  if (!secret) {
    throw new Error("Missing ADMIN_SECRET.");
  }

  return secret;
}
