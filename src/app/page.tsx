import Link from "next/link";
import { ChatPanel } from "@/components/chat-panel";
import { SetupNotice } from "@/components/setup-notice";
import { KNOWLEDGE_CATEGORIES } from "@/lib/constants";
import {
  getDailyMessageLimit,
  hasNvidiaEnv,
  hasSupabaseServerEnv,
} from "@/lib/config";

function PixelGardenScene() {
  return (
    <div className="pixel-garden-scene mt-5" aria-hidden="true">
      <span className="pixel-sun" />
      <span className="pixel-river" />
      <span className="pixel-tree pixel-tree--left" />
      <span className="pixel-tree pixel-tree--right" />
      <span className="pixel-bunny" />
      <span className="pixel-star-puff" />
      <span className="pixel-flower pixel-flower--one" />
      <span className="pixel-flower pixel-flower--two" />
      <span className="pixel-flower pixel-flower--three" />
    </div>
  );
}

export default function HomePage() {
  const hasRuntime = hasSupabaseServerEnv() && hasNvidiaEnv();
  const dailyLimit = getDailyMessageLimit();

  return (
    <main className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[minmax(230px,0.78fr)_minmax(540px,1.56fr)_minmax(230px,0.78fr)] xl:items-start">
        <div className="grid gap-4">
          <section className="glass-hero rounded-[22px] p-4 sm:p-5">
            <p className="kicker">
              Meet Jahnavi Bot
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-4xl xl:text-3xl">
              A cozy garden chatbot for getting to know Jahnavi.
            </h1>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
              Ask about her projects, skills, interests, background, or collaboration
              style inside a soft little Minecraft-inspired world.
            </p>

            <div className="mt-4 grid gap-2">
              <Link
                href="/knowledge"
                className="primary-button rounded-full px-4 py-2.5 text-center text-sm font-semibold"
              >
                Explore what it knows
              </Link>
              <Link
                href="/admin"
                className="secondary-button rounded-full px-4 py-2.5 text-center text-sm font-medium"
              >
                Open editor
              </Link>
            </div>
            <PixelGardenScene />
          </section>

          <section className="glass-panel rounded-[22px] p-4 sm:p-5">
            <p className="kicker">
              Knowledge map
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
              Topics to explore
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {KNOWLEDGE_CATEGORIES.map((category) => (
                <span
                  key={category}
                  className="source-chip rounded-full px-3 py-1.5 text-xs font-medium"
                >
                  {category}
                </span>
              ))}
            </div>
          </section>
        </div>

        <div className="chat-column grid gap-4">
          <ChatPanel isReady={hasRuntime} dailyLimit={dailyLimit} />
        </div>

        <div className="grid gap-4">
          <aside className="glass-panel rounded-[22px] p-4 sm:p-5">
            <p className="kicker">
              Why it matters
            </p>
            <h2 className="mt-2 text-2xl font-semibold leading-tight text-[var(--ink)]">
              Useful answers, planted in real notes.
            </h2>

            <div className="mt-4 grid gap-2">
              {[
                ["Grounded", "Replies grow from Jahnavi's own notes."],
                ["Organized", "Bio, projects, skills, hobbies, and FAQs stay easy to tend."],
                ["Honest", "If the bot does not know, it says so gently."],
              ].map(([title, body]) => (
                <article
                  key={title}
                  className="soft-block rounded-[16px] p-3"
                >
                  <h3 className="text-base font-semibold text-[var(--ink)]">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{body}</p>
                </article>
              ))}
            </div>
          </aside>

          <section className="glass-panel rounded-[22px] p-4 sm:p-5">
            <p className="kicker">
              Behind the scenes
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
              How it stays grounded
            </h2>
            <div className="mt-4 grid gap-2">
              {[
                "Jahnavi adds notes.",
                "The app finds relevant context.",
                "The bot answers from that context.",
              ].map((step, index) => (
                <div
                  key={step}
                  className="soft-block flex gap-3 rounded-[16px] p-3"
                >
                  <div className="step-badge flex h-8 w-8 shrink-0 items-center justify-center text-xs font-semibold">
                    {index + 1}
                  </div>
                  <p className="pt-1 text-sm leading-6 text-[var(--muted)]">{step}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>

      {!hasRuntime ? (
        <SetupNotice
          title="Jahnavi Bot is almost ready"
          body="Add the Supabase, NVIDIA, and admin settings in .env.local so the chat can answer with real knowledge."
          items={[
            "Fill NEXT_PUBLIC_SUPABASE_URL in .env.local.",
            "Fill SUPABASE_SERVICE_ROLE_KEY in .env.local.",
            "Fill NVIDIA_API_KEY in .env.local.",
            "Set ADMIN_SECRET so /admin can unlock.",
            "Run supabase/schema.sql in the Supabase SQL editor.",
            "Run npm run check:setup, then restart npm run dev.",
          ]}
        />
      ) : null}

    </main>
  );
}
