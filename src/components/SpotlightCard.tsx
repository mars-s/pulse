"use client";

import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { X } from "lucide-react";

const START = -110;
const SWEEP = 220;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

function Arc({ value, size, delay = 0 }: { value: number; size: number; delay?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const trackPath = describeArc(cx, cy, r, START, START + SWEEP);

  const progress = useMotionValue(0);
  const springProgress = useSpring(progress, { stiffness: 45, damping: 15 });

  useEffect(() => {
    const t = setTimeout(() => progress.set(Math.min(Math.max(value, 0), 100) / 100), 200 + delay);
    return () => clearTimeout(t);
  }, [value, progress, delay]);

  const dotX = useTransform(springProgress, (p) => polarToCartesian(cx, cy, r, START + p * SWEEP).x);
  const dotY = useTransform(springProgress, (p) => polarToCartesian(cx, cy, r, START + p * SWEEP).y);

  return (
    <svg width={size} height={size}>
      <path d={trackPath} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={2.5} strokeLinecap="round" />
      <motion.path
        d={trackPath}
        fill="none"
        stroke="white"
        strokeWidth={2.5}
        strokeLinecap="round"
        style={{ pathLength: springProgress }}
        pathLength={1}
      />
      <motion.circle r={5} fill="white" style={{ cx: dotX, cy: dotY }} />
    </svg>
  );
}

export function SpotlightCard({
  id,
  value,
  label,
  state,
  description,
  image,
  delay = 0,
  expandedContent,
}: {
  id: string;
  value: number;
  label: string;
  state: string;
  description: string;
  image: string;
  delay?: number;
  expandedContent?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <motion.button
        layoutId={`card-${id}`}
        onClick={() => setExpanded(true)}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="panel panel-large relative block w-full cursor-pointer overflow-hidden rounded-3xl text-left"
      >
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="h-full w-full object-cover opacity-70" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(180deg, rgba(10,10,10,0.15) 0%, rgba(10,10,10,0.55) 45%, rgba(10,10,10,0.96) 85%)" }}
          />
        </div>

        <div className="relative flex flex-col items-center px-8 pt-10 pb-9">
          <div className="relative" style={{ width: 220, height: 220 }}>
            <Arc value={value} size={220} delay={delay * 1000} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-medium tracking-[0.14em] text-white/70 uppercase">{label}</span>
              <span className="tabular text-6xl font-semibold text-white">
                <NumberFlow value={Math.round(value)} />
              </span>
            </div>
          </div>

          <div className="mt-1 flex flex-col items-center gap-2 text-center">
            <span className="font-serif-display text-2xl font-light text-white italic">{state}</span>
            <p className="max-w-xs text-sm text-white/70">{description}</p>
          </div>
        </div>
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
                layoutId={`card-${id}`}
                className="panel panel-large relative w-full max-w-xl max-h-[88vh] overflow-hidden rounded-3xl"
              >
                <div className="absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt="" className="h-full w-full object-cover opacity-50" />
                  <div
                    className="absolute inset-0"
                    style={{ background: "linear-gradient(180deg, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.75) 40%, rgba(10,10,10,0.98) 75%)" }}
                  />
                </div>
                <motion.button
                  onClick={() => setExpanded(false)}
                  initial={{ background: "rgba(255,255,255,0.1)" }}
                  whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.18)" }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full text-white/80 backdrop-blur-sm"
                  aria-label="Close"
                >
                  <X size={16} strokeWidth={2.25} />
                </motion.button>
                <div className="relative flex max-h-[88vh] flex-col items-center overflow-y-auto px-8 pt-10 pb-8">
                  <div className="relative" style={{ width: 220, height: 220 }}>
                    <Arc value={value} size={220} />
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[11px] font-medium tracking-[0.14em] text-white/70 uppercase">{label}</span>
                      <span className="tabular text-6xl font-semibold text-white">
                        <NumberFlow value={Math.round(value)} />
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 flex flex-col items-center gap-2 text-center">
                    <span className="font-serif-display text-2xl font-light text-white italic">{state}</span>
                    <p className="max-w-sm text-sm text-white/70">{description}</p>
                  </div>
                  {expandedContent && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="mt-6 w-full rounded-2xl bg-black/40 p-4"
                    >
                      {expandedContent}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
