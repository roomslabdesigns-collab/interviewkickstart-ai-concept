import { Card } from "./Card";

/** Stat in the reference site's style: big bright-blue number, small grey label. */
export function KpiCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="!p-5 text-center">
      <p className="text-[28px] font-semibold leading-tight text-brand-bright">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
      {hint ? <p className="mt-1 text-xs text-muted-2">{hint}</p> : null}
    </Card>
  );
}
