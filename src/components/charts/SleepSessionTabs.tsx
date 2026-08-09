"use client";

import { SleepHypnogram, type SleepSession } from "./SleepHypnogram";

function fmtDurationMinutes(mins?: number) {
  if (!mins) return null;
  if (mins < 60) return `${Math.round(mins)}m`;
  return `${Math.floor(mins / 60)}h ${Math.round(mins % 60)}m`;
}

function SessionLabel({ session }: { session: SleepSession }) {
  const duration = fmtDurationMinutes(session.minutesAsleep);
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-sm font-medium text-[var(--ink)]">{session.label}</span>
      {duration && <span className="tabular text-xs text-[var(--muted)]">{duration}</span>}
    </div>
  );
}

// Google can return a main overnight session plus daytime naps as separate
// entries. Main sleep is pinned at the top; any extra naps stack below in a
// scrollable list so the card doesn't grow unbounded.
export function SleepSessionTabs({ sessions }: { sessions: SleepSession[] }) {
  const usable = sessions.filter((s) => s.stages.length > 0);
  if (!usable.length) return null;
  const [main, ...naps] = usable;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {usable.length > 1 && <SessionLabel session={main} />}
        <SleepHypnogram stages={main.stages} showLegend={naps.length === 0} />
      </div>

      {naps.length > 0 && (
        <div className="flex max-h-64 flex-col gap-4 overflow-y-auto border-t border-white/10 pt-4">
          {naps.map((session, i) => (
            <div key={i} className="flex flex-col gap-2">
              <SessionLabel session={session} />
              <SleepHypnogram stages={session.stages} showLegend={i === naps.length - 1} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
