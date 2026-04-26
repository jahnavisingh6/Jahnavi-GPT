import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { isAdminAuthenticated } from "@/lib/admin";
import { hasSupabaseServerEnv } from "@/lib/config";
import { listConversationSessionGroups } from "@/lib/rag";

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

  const sessionGroups = await listConversationSessionGroups();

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
          Review chats by anonymous browser session to spot what Jahnavi Bot
          answered well and where it needs a little more knowledge.
        </p>
      </section>

      <section className="space-y-8">
        {sessionGroups.length ? (
          sessionGroups.map((group) => {
            const messageCount = group.bundles.reduce(
              (total, bundle) => total + bundle.messages.length,
              0,
            );

            return (
              <section key={group.session.session_id} className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="kicker">
                      Visitor session
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold text-[var(--ink)]">
                      {group.session.visitor_label}
                    </h2>
                    <p className="mt-2 text-xs leading-6 text-[var(--muted)]">
                      Session {group.session.session_id.slice(0, 8)}... · First seen{" "}
                      {new Date(group.session.first_seen_at).toLocaleString()} · Last seen{" "}
                      {new Date(group.session.last_seen_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="source-chip rounded-full px-4 py-2 text-xs font-semibold">
                      {group.bundles.length} conversations
                    </span>
                    <span className="source-chip rounded-full px-4 py-2 text-xs font-semibold">
                      {messageCount} messages
                    </span>
                  </div>
                </div>

                <div className="space-y-5">
                  {group.bundles.length ? (
                    group.bundles.map((bundle) => (
                      <article
                        key={bundle.thread.id}
                        className="glass-panel rounded-[30px] p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="kicker">
                              Conversation
                            </p>
                            <h3 className="mt-3 text-2xl font-semibold text-[var(--ink)]">
                              {bundle.thread.title || "Untitled conversation"}
                            </h3>
                          </div>
                          <div className="source-chip rounded-full px-4 py-2 text-xs font-semibold">
                            {bundle.messages.length} messages
                          </div>
                        </div>

                        <p className="mt-4 text-xs text-[var(--muted)]">
                          Last activity{" "}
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
                      This visitor session does not have any conversations yet.
                    </div>
                  )}
                </div>
              </section>
            );
          })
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
