"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";
import { Button } from "@/components/Button";

export function SettingsClient({ userId }: { userId: string }) {
  const settings = useQuery(api.settings.get, { userId });
  const save = useMutation(api.settings.save);

  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [saved, setSaved] = useState(false);

  if (settings === undefined) return <p className="text-sm text-[var(--muted)]">Loading...</p>;

  async function handleSave() {
    await save({
      userId,
      aiApiKey: apiKey.trim() ? apiKey.trim() : undefined,
      aiBaseUrl: baseUrl.trim() ? baseUrl.trim() : undefined,
      aiModel: model.trim() ? model.trim() : undefined,
      aiInsightsEnabled: enabled || (settings?.aiInsightsEnabled ?? false),
    });
    setApiKey("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const currentlyEnabled = settings.aiInsightsEnabled;

  return (
    <div className="flex flex-col gap-6">
      <div className="panel flex flex-col gap-4 rounded-lg p-5">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">AI insight provider</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Any OpenAI-compatible chat-completions endpoint works — OpenAI, OpenRouter, Groq, a local Ollama server,
            etc. Stored in your local Convex database, never sent back to the browser.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-[var(--muted)]">Endpoint URL</label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder={settings.aiBaseUrl}
            className="panel rounded-xl px-3 py-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted-dim)] focus:border-[var(--sage)]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-[var(--muted)]">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={settings.aiModel}
            className="panel rounded-xl px-3 py-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted-dim)] focus:border-[var(--sage)]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-[var(--muted)]">API key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={settings.hasApiKey ? "•••••••••••••••• (key saved)" : "sk-..."}
            className="panel rounded-xl px-3 py-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted-dim)] focus:border-[var(--sage)]"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
          <input
            type="checkbox"
            checked={enabled || currentlyEnabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={!settings.hasApiKey && !apiKey.trim()}
            className="h-4 w-4 accent-[var(--sage)]"
          />
          Enable AI insights on the dashboard
          {!settings.hasApiKey && !apiKey.trim() && (
            <span className="text-xs text-[var(--muted-dim)]">(add a key first)</span>
          )}
        </label>

        <div className="flex items-center gap-3">
          <Button variant="solid" onClick={handleSave}>
            Save
          </Button>
          {saved && <span className="text-xs text-[var(--sage)]">Saved</span>}
        </div>
      </div>
    </div>
  );
}
