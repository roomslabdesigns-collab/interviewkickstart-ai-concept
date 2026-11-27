export type WhyItem = { label: string; text: string };

export function WhyThisExists({ items }: { items: WhyItem[] }) {
  return (
    <section aria-labelledby="why-title" className="rounded-lg border border-border bg-surface p-5 sm:p-6">
      <h2 id="why-title" className="font-heading text-lg font-bold text-ink-dark">
        Why this exists
      </h2>
      <dl className="mt-3 space-y-2 text-sm text-muted">
        {items.map((item) => (
          <div key={item.label}>
            <dt className="inline font-semibold text-ink">{item.label}: </dt>
            <dd className="inline">{item.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
