"use client";

import { motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { RangeBar } from "@/components/RangeBar";
import { LucideIcon } from "lucide-react";

export function MetricRow({
  icon: Icon,
  label,
  value,
  unit = "",
  min,
  max,
  color,
}: {
  icon: LucideIcon;
  label: string;
  value?: number;
  unit?: string;
  min: number;
  max: number;
  color: string;
}) {
  return (
    <motion.div
      whileHover={{ x: 2 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="panel flex items-center gap-4 rounded-lg px-4 py-3.5"
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{ background: `color-mix(in srgb, ${color} 16%, transparent)` }}
      >
        <Icon size={16} strokeWidth={2} style={{ color }} />
      </div>
      <div className="flex-1">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-[var(--muted)]">{label}</span>
          <span className="tabular text-base font-medium text-[var(--ink)]">
            {value !== undefined ? (
              <>
                <NumberFlow value={value} />
                {unit}
              </>
            ) : (
              "–"
            )}
          </span>
        </div>
        {value !== undefined && (
          <div className="mt-2">
            <RangeBar value={value} min={min} max={max} color={color} unit={unit} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
