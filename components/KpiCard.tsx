import { Card } from "./Card";

export function KpiCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="!p-5">
      <p className="text-sm text-muted-2">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-tight text-brand-bright">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-2">{hint}</p> : null}
    </Card>
  );
}
