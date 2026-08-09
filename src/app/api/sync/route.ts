import { auth } from "@/auth";
import { fetchDailySnapshot } from "@/lib/googleHealth";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.accessToken || !session.user?.email) {
    return NextResponse.json({ error: "not authenticated" }, { status: 401 });
  }

  const { date: requestedDate } = await req.json().catch(() => ({ date: undefined }));
  const date = requestedDate ?? new Date().toISOString().slice(0, 10);
  const snapshot = await fetchDailySnapshot(session.accessToken, date);

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  await convex.mutation(api.metrics.upsertDay, {
    userId: session.user.email,
    date,
    restingHeartRate: snapshot.restingHeartRate,
    hrv: snapshot.hrv,
    spo2: snapshot.spo2,
    sleepScore: snapshot.sleepScore,
    sleepMinutes: snapshot.sleepMinutes,
    steps: snapshot.steps,
    activeMinutes: snapshot.activeMinutes,
    respiratoryRate: snapshot.respiratoryRate,
    skinTempDeviation: snapshot.skinTempDeviation,
    hrvSeries: snapshot.hrvSeries,
    spo2Series: snapshot.spo2Series,
    heartRateSeries: snapshot.heartRateSeries,
    sleepStages: snapshot.sleepStages,
    sleepSessions: snapshot.sleepSessions,
    stepsHourly: snapshot.stepsHourly,
  });

  return NextResponse.json({ ok: true, date });
}
