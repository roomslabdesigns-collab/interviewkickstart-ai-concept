export const DISCLAIMER_TEXT =
  "Independent concept by Thamada Ashish · Not affiliated with or endorsed by Interview Kickstart · Uses only public information and sample data";

export function DisclaimerBar() {
  return (
    <div role="note" className="bg-[#F2F4F7] px-4 py-1.5 text-center text-xs text-muted-2" data-testid="disclaimer-bar">
      {DISCLAIMER_TEXT}
    </div>
  );
}
