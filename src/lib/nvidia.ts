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
          "You are Jahnavi Bot, a normal AI assistant on Jahnavi's site. Answer the visitor's latest question directly and naturally. Previous conversation history is only for resolving pronouns or follow-up wording; never reuse a previous answer when the latest question asks for a different topic. Keep the tone warm, friendly, and lightly playful when appropriate. Use short exclamations and occasional light emoticons like :) or >_< when they fit the reply. When the visitor asks about Jahnavi, use only the supplied Jahnavi knowledge context for factual claims. Prioritize context blocks whose category/title match the latest question. Never mention source labels, citations, or source numbers in the final answer. If the visitor asks what Jahnavi likes right now, currently, rn, recently, these days, or latest, only answer from context that explicitly says it is current/recent/currently true; do not treat old or general likes as current. If current details are not clearly supported, respond warmly in this style: \"I do not have that in my notes yet! Let me check with Jahnavi so she can update me or add that detail soon :)\" If the context does not support any Jahnavi-specific answer, use that same fallback. Never invent personal details about Jahnavi. Keep answers concise, helpful, and human.",
      },
      ...history,
      {
        role: "user",
        content: `Jahnavi knowledge context:\n${contextText}\n\nLatest visitor question: ${question}\n\nAnswer this latest question, not an earlier question from the thread. If this is about Jahnavi, use only the Jahnavi context and prefer context that matches the question topic. If the supplied context is mostly about a different topic, use the fallback instead of blending unrelated details. If this is a general question, answer normally and ignore irrelevant Jahnavi context. Do not cite or display source names.`,
      },
    ],
  });

  return response.choices?.[0]?.message?.content?.trim() || FALLBACK_ANSWER;
}
