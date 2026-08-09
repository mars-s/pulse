"use client";

import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { formatMinutes, type BodyClock, type ClockPhase } from "@/lib/bodyClock";

// Monochrome by design (no legend, no per-phase hue) — phases read by texture
// density instead: the biological night is a solid fill, everything else
// recedes into a distinct pattern so flat colour isn't the only cue.
function phasePattern(phase: ClockPhase): string {
  const line = `rgba(245, 245, 240, ${Math.min(phase.intensity + 0.25, 1)})`;
  const base = `rgba(245, 245, 240, ${phase.intensity * 0.18})`;
  switch (phase.key) {
    case "night":
      return `rgba(245, 245, 240, ${phase.intensity})`;
    case "light":
      return `repeating-linear-gradient(45deg, ${line} 0px, ${line} 1.5px, transparent 1.5px, transparent 6px), ${base}`;
    case "peak":
      return `radial-gradient(${line} 1px, transparent 1px), ${base}`;
    case "exercise":
      return `repeating-linear-gradient(-45deg, ${line} 0px, ${line} 1.5px, transparent 1.5px, transparent 8px), ${base}`;
    case "winddown":
      return `repeating-linear-gradient(90deg, ${line} 0px, ${line} 1.5px, transparent 1.5px, transparent 5px), ${base}`;
    default:
      return base;
  }
}

export function BodyClockTimeline({ clock }: { clock: BodyClock }) {
  const totalStart = clock.bedTimeMinutes;
  const totalEnd = Math.max(...clock.phases.map((p) => p.endMinutes));
  const span = totalEnd - totalStart;

  const nowOfDay = new Date().getHours() * 60 + new Date().getMinutes();
  const nowUnwrapped = nowOfDay >= totalStart ? nowOfDay : nowOfDay + 1440;
  const nowPct = Math.min(Math.max(((nowUnwrapped - totalStart) / span) * 100, 0), 100);
  const showNow = nowUnwrapped >= totalStart && nowUnwrapped <= totalEnd;

  const [hovered, setHovered] = useState<number | null>(null);
  const [tooltipPct, setTooltipPct] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-[var(--muted)]">
          Typical bedtime <span className="tabular font-medium text-[var(--ink)]">{clock.bedTimeLabel}</span>
        </span>
        <span className="text-[var(--muted)]">
          Typical wake <span className="tabular font-medium text-[var(--ink)]">{clock.wakeTimeLabel}</span>
        </span>
      </div>

      <div className="relative pt-12">
        <AnimatePresence>
          {hovered !== null && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.9 }}
              transition={{ opacity: { duration: 0.15 }, scale: { type: "spring", stiffness: 450, damping: 26 } }}
              className="panel panel-raised tabular pointer-events-none absolute top-0 z-10 rounded-full px-3 py-1.5 text-xs whitespace-nowrap"
              style={{ left: `${tooltipPct}%`, transform: "translateX(-50%)" }}
            >
              <span className="font-medium text-[var(--ink)]">{clock.phases[hovered].label}</span>
              <span className="ml-2 text-[var(--muted)]">
                {formatMinutes(clock.phases[hovered].startMinutes)}–{formatMinutes(clock.phases[hovered].endMinutes)}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative h-3.5 overflow-visible rounded-full bg-white/5">
          {clock.phases.map((p, i) => {
            const left = ((p.startMinutes - totalStart) / span) * 100;
            const width = ((p.endMinutes - p.startMinutes) / span) * 100;
            const isHovered = hovered === i;
            return (
              <motion.div
                key={p.key}
                onMouseEnter={() => {
                  setHovered(i);
                  setTooltipPct(left + width / 2);
                }}
                onMouseLeave={() => setHovered(null)}
                className="absolute top-0 h-full cursor-pointer rounded-full"
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  background: phasePattern(p),
                  border: "1px solid rgba(245, 245, 240, 0.15)",
                  transformOrigin: "left",
                }}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{
                  scaleX: 1,
                  opacity: 1,
                  filter: isHovered ? "brightness(1.35)" : "brightness(1)",
                  scaleY: isHovered ? 1.4 : 1,
                }}
                transition={{
                  scaleX: { type: "spring", stiffness: 60, damping: 18, delay: i * 0.08 },
                  default: { type: "spring", stiffness: 400, damping: 24 },
                }}
              />
            );
          })}
          {showNow && (
            <motion.div
              className="absolute -top-1.5 h-6 w-0.5 rounded-full"
              style={{ left: `${nowPct}%`, background: "var(--sage)", boxShadow: "0 0 8px var(--sage)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            />
          )}
        </div>
      </div>

      <p className="text-xs text-[var(--muted-dim)]">Based on {clock.nights} synced night{clock.nights === 1 ? "" : "s"}.</p>
    </div>
  );
}
