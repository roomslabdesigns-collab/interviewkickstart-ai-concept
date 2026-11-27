/**
 * Client-side API access. In the normal app this is plain fetch() to the Next.js route handlers.
 * In the static GitHub Pages build (NEXT_PUBLIC_STATIC_DEMO=1) there is no server, so requests are
 * answered in the browser by the same demo-mode logic the server uses when no API key is set.
 */
export const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (!STATIC_DEMO) return fetch(path, init);
  const { handleStatic } = await import("./static-demo");
  return handleStatic(path, init);
}
