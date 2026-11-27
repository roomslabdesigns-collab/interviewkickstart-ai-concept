import { Card } from "./Card";

export function KpiCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="!p-5">
      <p className="text-sm text-muted-2">{label}</p>
      <p className="mt-1 font-heading text-3xl font-bold text-ink-dark">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-2">{hint}</p> : null}
    </Card>
  );
}
