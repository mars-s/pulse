"use client";

import { motion } from "motion/react";
import type { HealthRadar } from "@/lib/healthRadar";

const STATUS_COLOR: Record<string, string> = {
  elevated: "var(--coral)",
  low: "var(--coral)",
  normal: "var(--sage)",
  unknown: "var(--muted-dim)",
};

export function HealthRadarCard({ radar }: { radar: HealthRadar }) {
  const headline =
    radar.total === 0
      ? "Not enough history yet to build your baseline."
      : radar.flaggedCount === 0
        ? `All ${radar.total} tracked vitals are within your normal range.`
        : `${radar.flaggedCount} of ${radar.total} vitals are outside your normal range.`;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[var(--ink)]">{headline}</p>
      <div className="flex flex-col gap-2.5">
        {radar.vitals.map((v, i) => (
          <motion.div
            key={v.key}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, type: "spring", stiffness: 300, damping: 26 }}
            className="flex items-center gap-3"
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[v.status] }} />
            <span className="w-36 shrink-0 text-sm text-[var(--ink)]">{v.label}</span>
            <span className="text-xs text-[var(--muted)]">{v.detail}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
