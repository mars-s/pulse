"use client";

import { useId } from "react";

// Filled four-point sparkle with an Apple-Intelligence-style rainbow
// gradient — deliberately not the hollow/stroked lucide Sparkles icon,
// used as the marker for anywhere AI-generated content appears.
export function AiSparkle({ size = 14, className }: { size?: number; className?: string }) {
  const gradId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5AC8FA" />
          <stop offset="45%" stopColor="#BF5AF2" />
          <stop offset="100%" stopColor="#FF6482" />
        </linearGradient>
      </defs>
      <path d="M12 2L13.8 10.2 22 12 13.8 13.8 12 22 10.2 13.8 2 12 10.2 10.2Z" fill={`url(#${gradId})`} />
    </svg>
  );
}
