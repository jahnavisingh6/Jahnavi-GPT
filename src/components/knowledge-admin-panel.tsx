"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { KNOWLEDGE_CATEGORIES } from "@/lib/constants";
import { STARTER_ENTRIES } from "@/lib/starter-entries";
import type {
  KnowledgeEntryRecord,
  KnowledgeImportResult,
} from "@/lib/types";

type FormState = {
  category: string;
  title: string;
  body: string;
  isPublic: boolean;
};

type ImportFormState = {
  title: string;
  body: string;
  defaultCategory: string;
  isPublic: boolean;
};

const emptyForm: FormState = {
  category: KNOWLEDGE_CATEGORIES[0],
  title: "",
  body: "",
  isPublic: true,
};

const emptyImportForm: ImportFormState = {
  title: "Jahnavi master profile",
  body: "",
  defaultCategory: "Bio",
  isPublic: true,
};

function sortEntries(entries: KnowledgeEntryRecord[]) {
  return [...entries].sort(
    (left, right) =>
      new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime(),
  );
}

function mergeEntries(
  current: KnowledgeEntryRecord[],
  nextEntries: KnowledgeEntryRecord[],
) {
  const nextIds = new Set(nextEntries.map((entry) => entry.id));
  return sortEntries([
    ...nextEntries,
    ...current.filter((entry) => !nextIds.has(entry.id)),
  ]);
}

export function KnowledgeAdminPanel({
  initialEntries,
}: {
  initialEntries: KnowledgeEntryRecord[];
}) {
  const [entries, setEntries] = useState(() => sortEntries(initialEntries));
  const [form, setForm] = useState<FormState>(emptyForm);
  const [importForm, setImportForm] = useState<ImportFormState>(emptyImportForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  const totalPublicEntries = entries.filter((entry) => entry.is_public).length;

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function resetImportForm() {
    setImportForm(emptyImportForm);
  }

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  async function saveEntry() {
    clearMessages();

    const response = await fetch(
      editingId ? `/api/admin/knowledge/${editingId}` : "/api/admin/knowledge",
      {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      },
    );

    const data = (await response.json()) as KnowledgeEntryRecord | { error?: string };

    if (!response.ok || !("id" in data)) {
      throw new Error(
        ("error" in data && data.error) || "The knowledge entry could not be saved.",
      );
    }

    setEntries((current) => mergeEntries(current, [data]));
    setSuccess(editingId ? "Entry updated and re-indexed." : "Entry saved and indexed.");
    resetForm();
  }

  async function importEntries() {
    clearMessages();

    const response = await fetch("/api/admin/knowledge", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(importForm),
    });

    const data = (await response.json()) as KnowledgeImportResult | { error?: string };

    if (!response.ok || !("createdEntries" in data)) {
      throw new Error(
        ("error" in data && data.error) || "The bulk import could not be saved.",
      );
    }

    setEntries((current) => mergeEntries(current, data.createdEntries));
    setSuccess(
      data.createdEntries.length > 1
        ? `Imported and indexed ${data.createdEntries.length} entries.`
        : "Imported and indexed 1 entry.",
    );
    resetImportForm();
  }

  async function deleteEntry(entryId: string) {
    clearMessages();

    const response = await fetch(`/api/admin/knowledge/${entryId}`, {
      method: "DELETE",
    });

    const data = (await response.json()) as { error?: string };

    if (!response.ok) {
      throw new Error(data.error || "The knowledge entry could not be deleted.");
    }

    setEntries((current) => current.filter((entry) => entry.id !== entryId));
    setSuccess("Entry deleted.");

    if (editingId === entryId) {
      resetForm();
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", {
      method: "POST",
    });
    window.location.href = "/admin";
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">
      <section className="glass-panel rounded-[32px] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="kicker">Knowledge editor</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--ink)]">
              Curate Jahnavi Bot&apos;s notebook
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/conversations"
              className="secondary-button rounded-full px-4 py-2 text-sm font-medium"
            >
              View conversations
            </Link>
            <button
              type="button"
              onClick={() => startTransition(() => void logout())}
              className="primary-button rounded-full px-4 py-2 text-sm font-semibold"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="stat-card rounded-[24px] p-4">
            <p className="kicker">Total entries</p>
            <p className="mt-3 text-3xl font-semibold text-[var(--ink)]">{entries.length}</p>
          </div>
          <div className="stat-card rounded-[24px] p-4">
            <p className="kicker">Public entries</p>
            <p className="mt-3 text-3xl font-semibold text-[var(--ink)]">
              {totalPublicEntries}
            </p>
          </div>
          <div className="stat-card rounded-[24px] p-4">
            <p className="kicker">Current mode</p>
            <p className="mt-3 text-lg font-semibold text-[var(--ink)]">
              Friendly grounded bot
            </p>
          </div>
        </div>

        <div className="soft-block mt-8 rounded-[28px] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="kicker">Starter kit</p>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">
                Load a starter template, personalize the text, and save. Several
                small notes help the bot answer more naturally.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="secondary-button rounded-full px-4 py-2 text-xs font-medium"
            >
              Clear form
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {STARTER_ENTRIES.map((entry) => (
              <button
                key={`${entry.category}-${entry.title}`}
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({
                    category: entry.category,
                    title: entry.title,
                    body: entry.body,
                    isPublic: entry.isPublic,
                  });
                }}
                className="stat-card rounded-[22px] px-4 py-4 text-left transition hover:translate-y-[-1px]"
              >
                <p className="kicker">{entry.category}</p>
                <p className="mt-2 text-lg font-semibold text-[var(--ink)]">
                  {entry.title}
                </p>
                <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                  {entry.helper}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="soft-block mt-8 rounded-[28px] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="kicker">Quick import</p>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">
                Paste everything in one go. The importer will look for headings like
                <code className="mx-1 rounded bg-black/20 px-2 py-1 text-xs">
                  ## Bio
                </code>
                ,
                <code className="mx-1 rounded bg-black/20 px-2 py-1 text-xs">
                  ## Skills
                </code>
                , or
                <code className="mx-1 rounded bg-black/20 px-2 py-1 text-xs">
                  ## Project: Jahnavi GPT
                </code>
                and turn them into separate entries for you. If there are no headings,
                it will still save one large note.
              </p>
            </div>
            <button
              type="button"
              onClick={resetImportForm}
              className="secondary-button rounded-full px-4 py-2 text-xs font-medium"
            >
              Clear import
            </button>
          </div>

          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(() => {
                void importEntries().catch((caughtError) => {
                  setError(
                    caughtError instanceof Error
                      ? caughtError.message
                      : "The bulk import could not be saved.",
                  );
                });
              });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
              <label className="block">
                <span className="kicker mb-2 block">Import title</span>
                <input
                  value={importForm.title}
                  onChange={(event) =>
                    setImportForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className="input-field w-full rounded-[18px] px-4 py-3 text-sm"
                  placeholder="Jahnavi master profile"
                />
              </label>
              <label className="block">
                <span className="kicker mb-2 block">Default category</span>
                <select
                  value={importForm.defaultCategory}
                  onChange={(event) =>
                    setImportForm((current) => ({
                      ...current,
                      defaultCategory: event.target.value,
                    }))
                  }
                  className="input-field w-full rounded-[18px] px-4 py-3 text-sm"
                >
                  {KNOWLEDGE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="kicker mb-2 block">Paste-all text</span>
              <textarea
                value={importForm.body}
                onChange={(event) =>
                  setImportForm((current) => ({
                    ...current,
                    body: event.target.value,
                  }))
                }
                rows={14}
                className="input-field w-full rounded-[24px] px-4 py-4 text-sm leading-7"
                placeholder={`## Bio
Jahnavi is ...

## Skills
She is strong in ...

## Project: Jahnavi GPT
This project ...`}
              />
            </label>

            <label className="soft-block flex items-center gap-3 rounded-[18px] px-4 py-3 text-sm text-[var(--muted)]">
              <input
                type="checkbox"
                checked={importForm.isPublic}
                onChange={(event) =>
                  setImportForm((current) => ({
                    ...current,
                    isPublic: event.target.checked,
                  }))
                }
                className="friendly-checkbox h-4 w-4"
              />
              Use imported content in the public chat and knowledge map.
            </label>

            <div className="soft-block rounded-[18px] px-4 py-4 text-sm leading-7 text-[var(--muted)]">
              Tip: headings are optional. The importer understands Bio, Resume,
              Projects, Skills, Hobbies, Preferences, and FAQ labels, plus titles
              like <code className="rounded bg-black/20 px-2 py-1 text-xs">## Project: Something</code>.
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="primary-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {isPending ? "Importing and indexing..." : "Import everything"}
            </button>
          </form>
        </div>

        <form
          className="mt-8 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(() => {
              void saveEntry().catch((caughtError) => {
                setError(
                  caughtError instanceof Error
                    ? caughtError.message
                    : "The knowledge entry could not be saved.",
                );
              });
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
            <label className="block">
              <span className="kicker mb-2 block">Category</span>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value }))
                }
                className="input-field w-full rounded-[18px] px-4 py-3 text-sm"
              >
                {KNOWLEDGE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="kicker mb-2 block">Title</span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                className="input-field w-full rounded-[18px] px-4 py-3 text-sm"
                placeholder="A crisp label for this memory or fact"
              />
            </label>
          </div>

          <label className="block">
            <span className="kicker mb-2 block">Body</span>
            <textarea
              value={form.body}
              onChange={(event) =>
                setForm((current) => ({ ...current, body: event.target.value }))
              }
              rows={10}
              className="input-field w-full rounded-[24px] px-4 py-4 text-sm leading-7"
              placeholder="Write the facts, stories, tone notes, or project context you want Jahnavi Bot to use later."
            />
          </label>

          <label className="soft-block flex items-center gap-3 rounded-[18px] px-4 py-3 text-sm text-[var(--muted)]">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(event) =>
                setForm((current) => ({ ...current, isPublic: event.target.checked }))
              }
              className="friendly-checkbox h-4 w-4"
            />
              Public entries can be used by the chat and knowledge map.
          </label>

          {error ? (
            <p className="alert-panel rounded-2xl px-4 py-3 text-sm">{error}</p>
          ) : null}

          {success ? (
            <p className="source-chip rounded-2xl px-4 py-3 text-sm font-medium">
              {success}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="primary-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {isPending
                ? "Saving and indexing..."
                : editingId
                  ? "Update entry"
                  : "Save entry"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="secondary-button rounded-full px-5 py-3 text-sm font-medium"
              >
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="glass-panel rounded-[32px] p-6 sm:p-8">
        <p className="kicker">Stored entries</p>
        <h2 className="mt-2 text-3xl font-semibold text-[var(--ink)]">
          Current knowledge
        </h2>

        <div className="mt-6 space-y-4">
          {entries.length ? (
            entries.map((entry) => (
              <article
                key={entry.id}
                className="soft-block rounded-[24px] p-4 shadow-[0_14px_32px_rgba(0,0,0,0.16)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="kicker">{entry.category}</p>
                    <h3 className="mt-2 text-lg font-semibold text-[var(--ink)]">
                      {entry.title}
                    </h3>
                  </div>
                  <span
                    className={`entry-visibility-badge rounded-[8px] px-3 py-1 text-xs font-semibold ${
                      entry.is_public
                        ? "entry-visibility-badge--public"
                        : "entry-visibility-badge--private"
                    }`}
                  >
                    {entry.is_public ? "Public" : "Private"}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
                  {entry.body.length > 260 ? `${entry.body.slice(0, 260)}...` : entry.body}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[var(--muted)]">
                    Updated {new Date(entry.updated_at).toLocaleString()}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearMessages();
                        setEditingId(entry.id);
                        setForm({
                          category: entry.category,
                          title: entry.title,
                          body: entry.body,
                          isPublic: entry.is_public,
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="secondary-button rounded-full px-3 py-2 text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm("Delete this knowledge entry?")) {
                          return;
                        }

                        startTransition(() => {
                          void deleteEntry(entry.id).catch((caughtError) => {
                            setError(
                              caughtError instanceof Error
                                ? caughtError.message
                                : "The knowledge entry could not be deleted.",
                            );
                          });
                        });
                      }}
                      className="danger-button rounded-full px-3 py-2 text-xs font-medium"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="soft-block rounded-[24px] p-5 text-sm leading-7 text-[var(--muted)]">
              No knowledge entries yet. Add a first memory, import a profile, or save
              a project summary so Jahnavi Bot has something helpful to say.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
