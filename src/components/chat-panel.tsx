"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  ChatApiResponse,
  ChatUsageStatus,
  SourceLabel,
} from "@/lib/types";
import { SAMPLE_QUESTIONS } from "@/lib/constants";

type TranscriptMessage = {
  role: "user" | "assistant";
  content: string;
  sources?: SourceLabel[];
};

function AssistantAvatar() {
  return (
    <div className="bot-avatar" aria-hidden="true">
      <span className="bot-avatar__ear bot-avatar__ear--left" />
      <span className="bot-avatar__ear bot-avatar__ear--right" />
      <span className="bot-avatar__face">
        <span className="bot-avatar__eye" />
        <span className="bot-avatar__eye" />
        <span className="bot-avatar__mouth" />
      </span>
      <span className="bot-avatar__blossom" />
    </div>
  );
}

function ThinkingDots() {
  return (
    <span className="thinking-dots" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

function toFriendlyChatError(caughtError: unknown) {
  const message = caughtError instanceof Error ? caughtError.message : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("daily question limit")) {
    return "Jahnavi Bot is taking a little breather. You have reached today's chat limit, so please come back later.";
  }

  if (
    normalized.includes("credentials") ||
    normalized.includes("configured") ||
    normalized.includes("environment variables")
  ) {
    return "Jahnavi Bot is still getting set up. Please check back soon.";
  }

  return "Jahnavi Bot had a tiny hiccup while answering. Please try again in a moment.";
}

export function ChatPanel({
  isReady,
  dailyLimit,
}: {
  isReady: boolean;
  dailyLimit: number;
}) {
  const [input, setInput] = useState("");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TranscriptMessage[]>([
    {
      role: "assistant",
      content:
        "Hi, I am Jahnavi Bot. Ask me about Jahnavi's projects, background, interests, favorites, or random little details from her notes.",
    },
  ]);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<ChatUsageStatus | null>(null);
  const [isSending, setIsSending] = useState(false);
  const chatWindowRef = useRef<HTMLDivElement | null>(null);
  const isSendingRef = useRef(false);
  const hasConversationStarted = messages.length > 1 || isSending;

  useEffect(() => {
    const animationFrame = window.requestAnimationFrame(() => {
      if (!chatWindowRef.current) {
        return;
      }

      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [messages, isSending]);

  async function sendMessage(question: string) {
    const trimmed = question.trim();

    if (!trimmed || !isReady || isSendingRef.current) {
      return;
    }

    isSendingRef.current = true;
    setError("");
    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmed,
          threadId,
        }),
      });

      const data = (await response.json()) as ChatApiResponse | { error?: string };

      if ("usage" in data && data.usage) {
        setUsage(data.usage);
      }

      if (!response.ok || !("answer" in data)) {
        throw new Error(
          ("error" in data ? data.error : undefined) ||
            "Jahnavi Bot could not answer right now.",
        );
      }

      setThreadId(data.threadId);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources,
        },
      ]);
    } catch (caughtError) {
      setMessages((current) =>
        current[current.length - 1]?.role === "user" ? current.slice(0, -1) : current,
      );
      setError(toFriendlyChatError(caughtError));
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const question = String(formData.get("question") ?? "");
    void sendMessage(question);
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    event.preventDefault();
    void sendMessage(input);
  }

  function handlePromptClick(question: string) {
    void sendMessage(question);
  }

  return (
    <section className="glass-panel rounded-[22px] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="kicker">
            Friendly chat
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--ink)]">
            Ask Jahnavi Bot
          </h2>
        </div>
        <div className="source-chip rounded-full px-4 py-2 text-xs font-medium">
          {dailyLimit} questions each day
        </div>
      </div>

      {usage ? (
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          You have used {usage.used} of {usage.limit} questions in the last 24 hours.
          {usage.remaining > 0 ? ` ${usage.remaining} left.` : " You are at the limit right now."}
          {usage.resetsAt ? ` It resets around ${new Date(usage.resetsAt).toLocaleString()}.` : ""}
        </p>
      ) : null}

      <div
        ref={chatWindowRef}
        className={`chat-window mt-4 space-y-3 rounded-[18px] p-3 ${
          hasConversationStarted ? "chat-window--expanded" : "chat-window--idle"
        }`}
      >
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`message-row ${
              message.role === "assistant"
                ? "message-row--assistant"
                : "message-row--user"
            }`}
          >
            {message.role === "assistant" ? <AssistantAvatar /> : null}
            <article
              className={`rounded-[18px] p-3.5 ${
                message.role === "assistant"
                  ? "assistant-bubble"
                  : "user-bubble"
              }`}
            >
              <p className="text-xs font-semibold uppercase opacity-70">
                {message.role === "assistant" ? "Jahnavi Bot" : "You"}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7">
                {message.content}
              </p>
              {message.sources?.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {message.sources.map((source) => (
                    <span
                      key={`${source.entryId}-${source.title}`}
                      className="source-chip rounded-full px-3 py-1 text-xs font-medium"
                    >
                      {source.category}: {source.title}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          </div>
        ))}
        {isSending ? (
          <div className="message-row message-row--assistant" role="status">
            <AssistantAvatar />
            <article className="assistant-bubble rounded-[18px] p-3.5">
              <p className="text-xs font-semibold uppercase opacity-70">
                Jahnavi Bot
              </p>
              <p className="mt-2 flex items-center gap-3 text-sm leading-7">
                Thinking about that
                <ThinkingDots />
              </p>
            </article>
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="alert-panel mt-4 rounded-2xl px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <label className="block">
          <span className="sr-only">Ask a question</span>
          <textarea
            name="question"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder={
              isReady
                ? "Ask me anything about Jahnavi..."
                : "Jahnavi Bot will wake up once setup is finished."
            }
            disabled={!isReady || isSending}
            rows={4}
            className="input-field min-h-[112px] w-full rounded-[18px] px-4 py-3 text-sm leading-7 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => handlePromptClick(question)}
                disabled={!isReady || isSending}
                className="secondary-button rounded-full px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                {question}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={!isReady || isSending || !input.trim()}
            className="primary-button rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? "Thinking..." : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
