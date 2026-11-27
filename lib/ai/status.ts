import "server-only";

/** True when the Claude API key is configured. Without it, modules run in labelled demo mode. */
export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
