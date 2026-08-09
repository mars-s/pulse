"use client";

import { motion } from "motion/react";
import type { IllnessSignal } from "@/lib/illnessSignal";

const STATE_COLOR: Record<string, string> = {
  elevated: "var(--coral)",
  watch: "var(--amber)",
  clear: "var(--sage)",
  unknown: "var(--muted-dim)",
};

const TREND_LABEL: Record<string, string> = {
  rising: "Trending up over the last few days",
  falling: "Trending back down over the last few days",
  steady: "Holding steady over the last few days",
  unknown: "",
};

export function IllnessSignalCard({ signal }: { signal: IllnessSignal }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATE_COLOR[signal.state] }} />
        <p className="text-sm text-[var(--ink)]">{signal.headline}</p>
      </div>

      {signal.trend !== "unknown" && (
        <p className="text-xs text-[var(--muted)]">{TREND_LABEL[signal.trend]}</p>
      )}

      <div className="flex flex-col gap-2.5">
        {signal.vitals.map((v, i) => {
          const flagged = v.z !== undefined && v.z > 1.5;
          const watch = v.z !== undefined && v.z > 0.75 && !flagged;
          const color = v.z === undefined ? "var(--muted-dim)" : flagged ? "var(--coral)" : watch ? "var(--amber)" : "var(--sage)";
          return (
            <motion.div
              key={v.key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, type: "spring", stiffness: 300, damping: 26 }}
              className="flex items-center gap-3"
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
              <span className="w-36 shrink-0 text-sm text-[var(--ink)]">{v.label}</span>
              <span className="text-xs text-[var(--muted)]">{v.detail}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
