export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel rounded-lg p-6">
      <p className="mb-4 text-sm font-medium text-[var(--ink)]">{title}</p>
      {children}
    </div>
  );
}
