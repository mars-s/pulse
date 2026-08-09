"use client";

import { motion, AnimatePresence, useMotionValue, useSpring } from "motion/react";
import { useRef, useState } from "react";
import { LAG_SPRING } from "@/lib/motion";

type Stage = { type: string; startTime: string; endTime: string };

const STAGE_ORDER = ["AWAKE", "REM", "LIGHT", "DEEP"];
const STAGE_LABEL: Record<string, string> = {
  AWAKE: "AWAKE",
  REM: "REM",
  LIGHT: "CORE",
  DEEP: "DEEP",
};
// Apple Health system palette, per the user's spec.
const STAGE_COLOR: Record<string, string> = {
  AWAKE: "#ff9500",
  REM: "#5ac8fa",
  LIGHT: "#007aff",
  DEEP: "#5856d6",
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDuration(ms: number) {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function SleepHypnogram({ stages, showLegend = true }: { stages: Stage[]; showLegend?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const targetTooltipX = useMotionValue(0);
  const tooltipX = useSpring(targetTooltipX, LAG_SPRING);
  const targetCursorX = useMotionValue(0);
  const cursorX = useSpring(targetCursorX, LAG_SPRING);
  const [scrubTime, setScrubTime] = useState<string | null>(null);

  if (!stages.length) return null;

  const start = Math.min(...stages.map((s) => new Date(s.startTime).getTime()));
  const end = Math.max(...stages.map((s) => new Date(s.endTime).getTime()));
  const total = end - start;
  const rowHeight = 26;
  const rowGap = 6;

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    targetCursorX.set(ratio * rect.width);
    setScrubTime(new Date(start + ratio * total).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        onMouseMove={handleMove}
        onMouseLeave={() => {
          setHovered(null);
          setScrubTime(null);
        }}
        className="relative"
        style={{ height: rowHeight * STAGE_ORDER.length + rowGap * (STAGE_ORDER.length - 1) }}
      >
        {scrubTime && (
          <motion.div className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/25" style={{ x: cursorX }}>
            <span className="tabular absolute -top-6 -translate-x-1/2 text-[10px] text-[var(--muted)] whitespace-nowrap">
              {scrubTime}
            </span>
          </motion.div>
        )}

        {stages.map((s, i) => {
          const left = ((new Date(s.startTime).getTime() - start) / total) * 100;
          const width = ((new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / total) * 100;
          const row = STAGE_ORDER.indexOf(s.type);
          const isHovered = hovered === i;
          return (
            <motion.div
              key={i}
              onMouseEnter={(e) => {
                setHovered(i);
                const rect = containerRef.current?.getBoundingClientRect();
                if (rect) targetTooltipX.set(e.clientX - rect.left);
              }}
              className="absolute cursor-pointer rounded-[3px]"
              initial={{ scaleX: 0 }}
              animate={{
                scaleX: 1,
                opacity: hovered !== null && !isHovered ? 0.45 : 1,
                filter: isHovered ? "brightness(1.3)" : "brightness(1)",
              }}
              transition={{ scaleX: { delay: i * 0.015, duration: 0.4, ease: "easeOut" }, default: { duration: 0.15 } }}
              style={{
                transformOrigin: "left",
                left: `${left}%`,
                width: `${Math.max(width, 0.3)}%`,
                top: row * (rowHeight + rowGap),
                height: rowHeight,
                background: STAGE_COLOR[s.type] ?? "#52525b",
              }}
            />
          );
        })}

        <AnimatePresence>
          {hovered !== null && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.9 }}
              transition={{ opacity: { duration: 0.15 }, scale: { type: "spring", stiffness: 450, damping: 26 } }}
              className="tabular pointer-events-none absolute -top-11 z-10 flex items-center gap-2 rounded-full border border-[var(--panel-border)] bg-[var(--panel-raised)] py-1.5 pr-3 pl-2 text-xs whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
              style={{ left: tooltipX, x: "-50%" }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: STAGE_COLOR[stages[hovered].type] ?? "#52525b" }}
              />
              <span className="font-semibold tracking-wide text-[var(--ink)]">
                {STAGE_LABEL[stages[hovered].type] ?? stages[hovered].type}
              </span>
              <span className="text-[var(--muted)]">
                {fmtTime(stages[hovered].startTime)}–{fmtTime(stages[hovered].endTime)} ·{" "}
                {fmtDuration(new Date(stages[hovered].endTime).getTime() - new Date(stages[hovered].startTime).getTime())}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showLegend && (
        <div className="flex gap-4 text-xs text-[var(--muted)]">
          {STAGE_ORDER.map((s) => (
            <div key={s} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: STAGE_COLOR[s] }} />
              {STAGE_LABEL[s]}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export type SleepSession = {
  label: string;
  stages: Stage[];
  startTime: string;
  endTime: string;
  minutesAsleep?: number;
  minutesInPeriod?: number;
  sleepScore?: number;
};
