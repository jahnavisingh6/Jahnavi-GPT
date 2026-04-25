export function SetupNotice({
  title,
  body,
  items,
}: {
  title: string;
  body: string;
  items?: string[];
}) {
  return (
    <div className="glass-panel rounded-[28px] p-6">
      <p className="kicker">
        Setup needed
      </p>
      <h2 className="mt-3 text-2xl font-semibold text-[var(--ink)]">{title}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">{body}</p>
      {items?.length ? (
        <div className="soft-block mt-5 rounded-[24px] p-4">
          <p className="kicker">
            Checklist
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-[var(--muted)]">
            {items.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="pt-1 text-[var(--accent-strong)]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
