"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { AiSparkle } from "./AiSparkle";

// Lazy-fetched, one-sentence AI commentary on an already-computed value.
// Renders nothing at all until `active` (expanded + AI enabled) — no
// placeholder, no empty box — and fetches at most once per mount.
export function AiNoteBlock({
  active,
  title,
  value,
  formula,
  context,
}: {
  active: boolean;
  title: string;
  value: string;
  formula?: string;
  context?: Record<string, unknown>;
}) {
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!active || note || loading) return;
    setLoading(true);
    setError(false);
    fetch("/api/insight-note", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, value, formula, metrics: context }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json();
      })
      .then((data) => setNote(data.note))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!active) return null;

  return (
    <>
      {(loading || note) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-xl bg-[color-mix(in_srgb,var(--sage)_10%,transparent)] p-3"
        >
          <AiSparkle size={14} className="mt-0.5 shrink-0" />
          <p className="text-sm leading-relaxed text-[var(--ink)]">
            {loading ? <span className="text-[var(--muted)]">Thinking…</span> : note}
          </p>
        </motion.div>
      )}
      {error && !loading && <p className="text-xs text-[var(--muted-dim)]">Couldn&apos;t reach the AI provider.</p>}
    </>
  );
}
