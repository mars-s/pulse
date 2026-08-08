"use client";

import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";

export function RangeBar({
  value,
  min,
  max,
  color,
  unit = "",
}: {
  value: number;
  min: number;
  max: number;
  color: string;
  unit?: string;
}) {
  const pct = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
  const [hovered, setHovered] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <div
        className="relative flex h-4 items-center"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/8" />
        <motion.div
          className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 16, delay: 0.2 }}
        />
        <motion.div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2"
          style={{ borderColor: color, background: "var(--panel)" }}
          initial={{ left: "0%", scale: 1 }}
          animate={{ left: `${pct}%`, scale: hovered ? 1.4 : 1 }}
          transition={{
            left: { type: "spring", stiffness: 60, damping: 16, delay: 0.2 },
            scale: { type: "spring", stiffness: 500, damping: 20 },
          }}
        />
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, y: 4, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 450, damping: 26 }}
              className="panel tabular pointer-events-none absolute -top-8 -translate-x-1/2 rounded-md px-2 py-1 text-[11px] whitespace-nowrap text-[var(--ink)]"
              style={{ left: `${pct}%` }}
            >
              {value}
              {unit}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex justify-between text-[11px] text-[var(--muted-dim)] tabular">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
