"use client";

import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { AiSparkle } from "@/components/ui/AiSparkle";

type IconType = React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>;

export function InsightTile({
  id,
  icon: Icon,
  title,
  value,
  formula,
  userId,
  aiEnabled,
  aiContext,
}: {
  id: string;
  icon: IconType;
  title: string;
  value: string;
  formula?: string;
  userId?: string;
  aiEnabled?: boolean;
  aiContext?: Record<string, unknown>;
}) {
  const [expanded, setExpanded] = useState(false);
  const expandable = !!formula;

  const showAi = !!(aiEnabled && userId);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(false);

  // AI note is fetched lazily from the expand click rather than an effect
  // (at most once per mount; failures surface as an inline error message).
  const fetchAiNote = () => {
    if (!showAi || aiNote || aiLoading) return;
    setAiLoading(true);
    setAiError(false);
    fetch("/api/insight-note", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, value, formula, metrics: aiContext }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json();
      })
      .then((data) => setAiNote(data.note))
      .catch(() => setAiError(true))
      .finally(() => setAiLoading(false));
  };

  return (
    <>
      <motion.button
        layoutId={`tile-${id}`}
        onClick={() => {
          if (!expandable) return;
          setExpanded(true);
          fetchAiNote();
        }}
        whileHover={expandable ? { scale: 1.015 } : undefined}
        whileTap={expandable ? { scale: 0.985 } : undefined}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
        className="panel flex w-full items-center gap-3 rounded-2xl p-4 text-left"
        style={{ cursor: expandable ? "pointer" : "default" }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sage)_18%,transparent)]">
          <Icon size={17} strokeWidth={2} style={{ color: "var(--sage)" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[var(--muted)]">{title}</p>
          <p className="tabular text-lg font-semibold text-[var(--ink)]">{value}</p>
        </div>
        {expandable && <ChevronRight size={16} className="shrink-0 text-[var(--muted-dim)]" />}
      </motion.button>

      <AnimatePresence>
        {expanded && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setExpanded(false)}
              className="fixed inset-0 z-40 bg-black/70"
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
              <motion.div
                layoutId={`tile-${id}`}
                className="panel panel-raised relative w-full max-w-sm rounded-3xl p-6"
              >
                <motion.button
                  onClick={() => setExpanded(false)}
                  initial={{ background: "rgba(255,255,255,0.06)" }}
                  whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.14)" }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)]"
                  aria-label="Close"
                >
                  <X size={16} strokeWidth={2.25} />
                </motion.button>

                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sage)_18%,transparent)]">
                  <Icon size={19} strokeWidth={2} style={{ color: "var(--sage)" }} />
                </div>

                <p className="mt-4 text-sm text-[var(--muted)]">{title}</p>
                <p className="tabular text-4xl font-semibold text-[var(--ink)]">{value}</p>

                {formula && (
                  <div className="mt-5 rounded-xl bg-black/25 p-3">
                    <p className="text-[10px] font-medium tracking-[0.1em] text-[var(--muted-dim)] uppercase">Formula</p>
                    <p className="tabular mt-1 text-sm text-[var(--ink)]">{formula}</p>
                  </div>
                )}

                {showAi && (aiLoading || aiNote) && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 flex items-start gap-2 rounded-xl bg-[color-mix(in_srgb,var(--sage)_10%,transparent)] p-3"
                  >
                    <AiSparkle size={14} className="mt-0.5 shrink-0" />
                    <p className="text-sm leading-relaxed text-[var(--ink)]">
                      {aiLoading ? <span className="text-[var(--muted)]">Thinking…</span> : aiNote}
                    </p>
                  </motion.div>
                )}
                {showAi && aiError && !aiLoading && (
                  <p className="mt-4 text-xs text-[var(--muted-dim)]">Couldn&apos;t reach the AI provider.</p>
                )}
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
