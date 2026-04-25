import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { isAdminAuthenticated } from "@/lib/admin";
import { hasSupabaseServerEnv } from "@/lib/config";
import { listConversationBundles } from "@/lib/rag";

export const dynamic = "force-dynamic";

export default async function AdminConversationsPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    redirect("/admin");
  }

  if (!hasSupabaseServerEnv()) {
    return (
      <SetupNotice
        title="Supabase is not connected yet"
        body="Conversation history lives in Supabase. Add your environment variables and run the schema before loading this page."
        items={[
          "Fill NEXT_PUBLIC_SUPABASE_URL in .env.local.",
          "Fill SUPABASE_SERVICE_ROLE_KEY in .env.local.",
          "Run supabase/schema.sql in the Supabase SQL editor.",
          "Restart npm run dev after editing env files.",
        ]}
      />
    );
  }

  const bundles = await listConversationBundles();

  return (
    <main className="space-y-6">
      <section className="glass-hero rounded-[36px] p-7 sm:p-10">
        <p className="kicker">
          Conversation notes
        </p>
        <h1 className="mt-4 text-5xl font-semibold leading-[0.98] text-[var(--ink)] sm:text-6xl">
          See what visitors are curious about.
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">
          Review chats to spot what Jahnavi Bot answered well and where it needs a
          little more knowledge.
        </p>
      </section>

      <section className="space-y-5">
        {bundles.length ? (
          bundles.map((bundle) => (
            <article
              key={bundle.thread.id}
              className="glass-panel rounded-[30px] p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="kicker">
                    Thread
                  </p>
                  <h2 className="mt-3 text-2xl font-semibold text-[var(--ink)]">
                    {bundle.thread.title || "Untitled conversation"}
                  </h2>
                </div>
                <div className="source-chip rounded-full px-4 py-2 text-xs font-semibold">
                  {bundle.messages.length} messages
                </div>
              </div>

              <p className="mt-4 text-xs text-[var(--muted)]">
                Session {bundle.thread.session_id.slice(0, 8)}... · Last activity{" "}
                {new Date(bundle.thread.last_question_at).toLocaleString()}
              </p>

              <div className="mt-6 space-y-3">
                {bundle.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-[24px] p-4 ${
                      message.role === "assistant"
                        ? "assistant-bubble"
                        : "user-bubble"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold uppercase opacity-70">
                        {message.role === "assistant" ? "Jahnavi Bot" : "Visitor"}
                      </p>
                      {message.is_fallback ? (
                        <span className="alert-panel rounded-full px-3 py-1 text-[11px] font-semibold">
                          Needs more context
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7">
                      {message.content}
                    </p>

                    {message.sources?.length ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {message.sources.map((source) => (
                          <span
                            key={`${message.id}-${source.entryId}`}
                            className="source-chip rounded-full px-3 py-1 text-xs font-medium"
                          >
                            {source.category}: {source.title}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </article>
          ))
        ) : (
          <div className="glass-panel rounded-[28px] p-6 text-sm leading-7 text-[var(--muted)]">
            No conversation history yet. Visitor chats will appear here once Jahnavi
            Bot starts answering questions.
          </div>
        )}
      </section>
    </main>
  );
}
