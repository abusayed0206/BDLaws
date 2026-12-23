interface PanelProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

/** One group of settings, separated by a rule instead of a box. */
export default function Panel({ title, description, children }: PanelProps) {
  return (
    <section className="border-t border-[var(--border)] py-6">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
      {description && <p className="mt-1 text-[var(--text-secondary)]">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
