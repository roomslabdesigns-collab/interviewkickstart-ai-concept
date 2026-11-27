import type { ReviewInput } from "./schema";

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Expects columns: date, source, rating, text (header row required, any order). */
export function reviewsFromCsv(text: string): ReviewInput[] {
  const [header, ...body] = parseCsv(text);
  if (!header) return [];
  const idx = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
  const iDate = idx("date");
  const iSource = idx("source");
  const iRating = idx("rating");
  const iText = idx("text");
  if (iText < 0) throw new Error('CSV needs a "text" column (plus date, source, rating).');
  return body
    .map((cols, n) => {
      const rating = iRating >= 0 ? Number(cols[iRating]) : NaN;
      return {
        id: `csv-${n + 1}`,
        date: iDate >= 0 ? (cols[iDate] ?? "").trim() : "",
        source: iSource >= 0 ? (cols[iSource] ?? "").trim() : "upload",
        rating: Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : null,
        text: (cols[iText] ?? "").trim().slice(0, 3000),
      };
    })
    .filter((r) => r.text);
}

/** One review per non-empty line (or per blank-line-separated block). */
export function reviewsFromText(text: string): ReviewInput[] {
  const blocks = text.includes("\n\n") ? text.split(/\n\s*\n/) : text.split("\n");
  return blocks
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t, n) => ({ id: `text-${n + 1}`, date: "", source: "pasted", rating: null, text: t.slice(0, 3000) }));
}
