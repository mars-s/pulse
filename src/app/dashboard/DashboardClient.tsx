"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { DashboardView } from "@/components/DashboardView";
import { Button } from "@/components/Button";
import { useState } from "react";

export function DashboardClient({ userId }: { userId: string }) {
  const days = useQuery(api.metrics.recent, { userId, days: 14 });
  const [syncing, setSyncing] = useState(false);

  const today = days?.at(-1);

  async function sync() {
    setSyncing(true);
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } finally {
      setSyncing(false);
    }
  }

  if (days === undefined) {
    return <p className="text-sm text-[var(--muted)]">Loading...</p>;
  }

  if (!today) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-[var(--muted)]">No data yet. Pull today&apos;s stats from your Fitbit Air.</p>
        <Button variant="solid" onClick={sync} disabled={syncing}>
          {syncing ? "Syncing…" : "Sync now"}
        </Button>
      </div>
    );
  }

  return (
    <DashboardView
      today={today}
      history={days}
      userId={userId}
      actions={
        <Button onClick={sync} disabled={syncing}>
          {syncing ? "Syncing…" : "Sync"}
        </Button>
      }
    />
  );
}
