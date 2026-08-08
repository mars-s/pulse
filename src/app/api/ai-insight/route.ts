import { auth } from "@/auth";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "not authenticated" }, { status: 401 });
  }
  const userId = session.user.email;
  const { date, metrics } = await req.json();

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  const settings = await convex.query(api.settings.getWithKey, { userId });
  if (!settings.openaiApiKey) {
    return NextResponse.json({ error: "no API key configured" }, { status: 400 });
  }

  const prompt = `You are a terse, honest health-instrument coach. Given today's biometrics, respond with exactly two lines, no preamble:
SUMMARY: <one sentence, plain language, what today's data actually shows>
TIP: <one short, concrete, actionable suggestion for today>

Data: ${JSON.stringify(metrics)}`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.openaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 150,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: `OpenAI error: ${res.status} ${await res.text()}` }, { status: 502 });
  }

  const json = await res.json();
  const text: string = json.choices?.[0]?.message?.content ?? "";
  const summaryMatch = text.match(/SUMMARY:\s*(.+)/i);
  const tipMatch = text.match(/TIP:\s*(.+)/i);
  const aiSummary = summaryMatch?.[1]?.trim() ?? text.trim();
  const aiTip = tipMatch?.[1]?.trim() ?? "";

  await convex.mutation(api.metrics.saveAiInsight, { userId, date, aiSummary, aiTip });

  return NextResponse.json({ aiSummary, aiTip });
}
