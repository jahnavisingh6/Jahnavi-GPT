import { SetupNotice } from "@/components/setup-notice";
import { getPublicKnowledgeMap } from "@/lib/rag";
import { hasSupabaseServerEnv } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  if (!hasSupabaseServerEnv()) {
    return (
      <SetupNotice
        title="The knowledge map is waiting"
        body="Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local, then run the schema so Jahnavi Bot can show real topics."
        items={[
          "Fill NEXT_PUBLIC_SUPABASE_URL in .env.local.",
          "Fill SUPABASE_SERVICE_ROLE_KEY in .env.local.",
          "Run supabase/schema.sql in the Supabase SQL editor.",
          "Restart npm run dev after editing env files.",
        ]}
      />
    );
  }

  const groups = await getPublicKnowledgeMap();

  return (
    <main className="space-y-6">
      <section className="glass-hero rounded-[36px] p-7 sm:p-10">
        <p className="kicker">
          Knowledge map
        </p>
        <h1 className="mt-4 text-5xl font-semibold leading-[0.98] text-[var(--ink)] sm:text-6xl">
          What Jahnavi Bot knows about.
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">
          A quick peek at the friendly little shelves behind the chat. These are the
          public topics the bot can use when it answers.
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {groups.length ? (
          groups.map((group) => (
            <article
              key={group.category}
              className="glass-panel rounded-[30px] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="kicker">
                    Category
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold text-[var(--ink)]">
                    {group.category}
                  </h2>
                </div>
                <span className="source-chip rounded-full px-3 py-2 text-xs font-semibold">
                  {group.count} entr{group.count === 1 ? "y" : "ies"}
                </span>
              </div>

              <div className="mt-6 space-y-2">
                {group.exampleTitles.map((title) => (
                  <div
                    key={title}
                    className="soft-block rounded-[18px] px-4 py-3 text-sm text-[var(--muted)]"
                  >
                    {title}
                  </div>
                ))}
              </div>

              <p className="mt-6 text-xs text-[var(--muted)]">
                Last touched{" "}
                {group.updatedAt
                  ? new Date(group.updatedAt).toLocaleString()
                  : "recently"}
              </p>
            </article>
          ))
        ) : (
          <div className="glass-panel rounded-[28px] p-6 text-sm leading-7 text-[var(--muted)]">
            No public entries yet. Add a few notes in the editor and Jahnavi Bot will
            start showing its topics here.
          </div>
        )}
      </section>
    </main>
  );
}
