// Settings stores the full chat-completions URL (what the old raw-fetch
// insight route needed, and what's simplest for a user to paste from
// provider docs). @ai-sdk/openai-compatible wants just the API base and
// appends "/chat/completions" itself, so strip that suffix if present.
export function toProviderBaseUrl(url: string): string {
  return url.replace(/\/chat\/completions\/?$/, "");
}
