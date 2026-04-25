import { FALLBACK_ANSWER } from "@/lib/constants";
import { requireNvidiaEnv } from "@/lib/config";

type EmbeddingResponse = {
  data?: Array<{ embedding?: number[] }>;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

type PromptHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

async function nvidiaPost<T>(path: string, body: unknown) {
  const { apiKey, baseUrl } = requireNvidiaEnv();
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`NVIDIA request failed (${response.status}): ${errorText}`);
  }

  return (await response.json()) as T;
}

export async function embedTexts(
  texts: string[],
  inputType: "query" | "passage",
) {
  if (!texts.length) {
    return [];
  }

  const { embedModel } = requireNvidiaEnv();
  const input = texts.map((text) => `${inputType}: ${text}`);

  const response = await nvidiaPost<EmbeddingResponse>("/embeddings", {
    model: embedModel,
    input,
    encoding_format: "float",
  });

  return (response.data ?? []).map((item) => item.embedding ?? []);
}

export async function generateGroundedAnswer({
  question,
  history,
  contextBlocks,
}: {
  question: string;
  history: PromptHistoryMessage[];
  contextBlocks: Array<{
    category: string;
    title: string;
    content: string;
  }>;
}) {
  const { chatModel } = requireNvidiaEnv();

  const contextText = contextBlocks.length
    ? contextBlocks
        .map(
          (block, index) =>
            `[Source ${index + 1}] ${block.category} / ${block.title}\n${block.content}`,
        )
        .join("\n\n")
    : "No relevant Jahnavi knowledge context was retrieved.";

  const response = await nvidiaPost<ChatCompletionResponse>("/chat/completions", {
    model: chatModel,
    temperature: 0.2,
    top_p: 0.8,
    messages: [
      {
        role: "system",
        content:
          "You are Jahnavi Bot, a normal AI assistant on Jahnavi's site. Answer general questions directly and naturally. Keep the tone warm, friendly, and lightly playful when appropriate. Use short exclamations and occasional light emoticons like :) or >_< when they fit the reply. When the visitor asks about Jahnavi, use only the supplied Jahnavi knowledge context for factual claims. If that context does not support a Jahnavi-specific answer, respond warmly in this style: \"I do not have that in my notes yet! Let me check with Jahnavi so she can update me or add that detail soon :)\" Never invent personal details about Jahnavi. Keep answers concise, helpful, and human.",
      },
      ...history,
      {
        role: "user",
        content: `Jahnavi knowledge context:\n${contextText}\n\nVisitor question: ${question}\n\nIf this is about Jahnavi, use only the Jahnavi context. If this is a general question, answer normally and ignore irrelevant Jahnavi context.`,
      },
    ],
  });

  return response.choices?.[0]?.message?.content?.trim() || FALLBACK_ANSWER;
}
