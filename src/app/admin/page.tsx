import Link from "next/link";
import { AdminLoginForm } from "@/components/admin-login-form";
import { KnowledgeAdminPanel } from "@/components/knowledge-admin-panel";
import { SetupNotice } from "@/components/setup-notice";
import {
  hasAdminSecret,
  hasNvidiaEnv,
  hasSupabaseServerEnv,
} from "@/lib/config";
import { isAdminAuthenticated } from "@/lib/admin";
import { listKnowledgeEntries } from "@/lib/rag";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!hasAdminSecret()) {
    return (
      <SetupNotice
        title="Add an ADMIN_SECRET to unlock the editor"
        body="Set ADMIN_SECRET in .env.local before managing Jahnavi Bot's knowledge."
        items={[
          "Set ADMIN_SECRET in .env.local.",
          "Restart npm run dev after editing env files.",
          "Come back to /admin and log in with that same secret.",
        ]}
      />
    );
  }

  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return (
      <main className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <AdminLoginForm />
        <section className="glass-panel rounded-[32px] p-6 sm:p-8">
          <p className="kicker">
            Bot notebook
          </p>
          <h1 className="mt-3 text-4xl font-semibold text-[var(--ink)]">
            This is where Jahnavi Bot learns what to say.
          </h1>
          <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--muted)]">
            <p>You can add bio notes, resume details, projects, hobbies, and preferences.</p>
            <p>Every saved entry gets chunked and embedded for retrieval.</p>
            <p>
              You can also review the conversation history to see what visitors are
              asking and where the knowledge base still feels thin.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/"
              className="secondary-button rounded-full px-5 py-3 text-sm font-medium"
            >
              Back to chat
            </Link>
            <Link
              href="/knowledge"
              className="primary-button rounded-full px-5 py-3 text-sm font-semibold"
            >
              View knowledge map
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!hasSupabaseServerEnv() || !hasNvidiaEnv()) {
    return (
      <SetupNotice
          title="Connect Supabase and NVIDIA before editing"
          body="The admin session is active, but saving knowledge still needs Supabase plus a NVIDIA API key configured in .env.local."
        items={[
          "Fill NEXT_PUBLIC_SUPABASE_URL in .env.local.",
          "Fill SUPABASE_SERVICE_ROLE_KEY in .env.local.",
          "Fill NVIDIA_API_KEY in .env.local.",
          "Run supabase/schema.sql in the Supabase SQL editor.",
          "Restart npm run dev before saving knowledge entries.",
        ]}
      />
    );
  }

  const entries = await listKnowledgeEntries();

  return (
    <main className="space-y-6">
      <section className="glass-hero rounded-[36px] p-7 sm:p-10">
        <p className="kicker">
          Admin workspace
        </p>
        <h1 className="mt-4 text-5xl font-semibold leading-[0.98] text-[var(--ink)] sm:text-6xl">
          Keep Jahnavi Bot&apos;s answers sweet and accurate.
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">
          Add the facts, stories, projects, and preferences the bot should use when
          visitors ask about Jahnavi.
        </p>
      </section>

      <KnowledgeAdminPanel initialEntries={entries} />
    </main>
  );
}
