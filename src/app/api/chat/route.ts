import { auth } from "@/auth";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import { toProviderBaseUrl } from "@/lib/aiProvider";
import type { HealthDataResult, HealthDataTrendRow } from "@/lib/healthDataTool";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { streamText, tool, convertToModelMessages, toUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { z } from "zod";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return new Response("not authenticated", { status: 401 });
  }
  const userId = session.user.email;
  const { messages }: { messages: UIMessage[] } = await req.json();

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  const settings = await convex.query(api.settings.getWithKey, { userId });
  if (!settings.aiApiKey) {
    return new Response("no API key configured", { status: 400 });
  }

  const provider = createOpenAICompatible({
    name: "pulse-ai",
    apiKey: settings.aiApiKey,
    baseURL: toProviderBaseUrl(settings.aiBaseUrl),
  });

  const todayDate = new Date().toISOString().slice(0, 10);

  const result = streamText({
    model: provider(settings.aiModel),
    system: `You are Pulse's health-instrument coach. You have access to the user's Fitbit Air biometric history via the getHealthData tool — always call it rather than guessing at numbers. Today's date is ${todayDate}. Be terse, honest, and specific. When you reference a metric, use the tool's actual values, not estimates.`,
    messages: await convertToModelMessages(messages),
    tools: {
      getHealthData: tool({
        description:
          "Fetch the user's biometric history. `days` returns that many recent days of daily summary metrics (for trends). `date` (YYYY-MM-DD) additionally fetches full intraday detail for that one day (HRV/SpO2/heart-rate samples, sleep sessions, hourly steps).",
        inputSchema: z.object({
          days: z.number().min(1).max(60).default(7).describe("How many recent days of trend data to fetch"),
          date: z.string().optional().describe("Optional specific date (YYYY-MM-DD) to fetch full intraday detail for"),
        }),
        execute: async ({ days, date }): Promise<HealthDataResult> => {
          const rows = await convex.query(api.metrics.recent, { userId, days });
          const trend: HealthDataTrendRow[] = rows.map((r) => ({
            date: r.date,
            restingHeartRate: r.restingHeartRate,
            hrv: r.hrv,
            spo2: r.spo2,
            sleepScore: r.sleepScore,
            sleepMinutes: r.sleepMinutes,
            steps: r.steps,
            activeMinutes: r.activeMinutes,
            respiratoryRate: r.respiratoryRate,
            skinTempDeviation: r.skinTempDeviation,
          }));

          let detail: HealthDataResult["detail"];
          if (date) {
            const found = rows.find((r) => r.date === date) ?? (await convex.query(api.metrics.getByDate, { userId, date }));
            if (found) {
              detail = {
                date: found.date,
                restingHeartRate: found.restingHeartRate,
                hrv: found.hrv,
                spo2: found.spo2,
                sleepScore: found.sleepScore,
                sleepMinutes: found.sleepMinutes,
                steps: found.steps,
                activeMinutes: found.activeMinutes,
                respiratoryRate: found.respiratoryRate,
                skinTempDeviation: found.skinTempDeviation,
                hrvSeries: found.hrvSeries,
                spo2Series: found.spo2Series,
                heartRateSeries: found.heartRateSeries,
                sleepSessions: found.sleepSessions,
                stepsHourly: found.stepsHourly,
              };
            }
          }

          return { trend, detail };
        },
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
