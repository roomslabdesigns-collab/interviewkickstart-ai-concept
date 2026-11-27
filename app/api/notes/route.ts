import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

const MAX_BYTES = 5 * 1024 * 1024;

/** Extracts text from an uploaded PDF so it can be added to the TA's notes. */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload a PDF file." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "application/pdf") {
    return NextResponse.json({ error: "Upload a PDF file." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "PDF is too large (max 5 MB)." }, { status: 413 });
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = Array.isArray(text) ? text : [text];
    return NextResponse.json({ text: pages.join("\n\n").slice(0, 60_000) });
  } catch {
    return NextResponse.json({ error: "Couldn't read that PDF." }, { status: 422 });
  }
}
