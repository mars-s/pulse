import { auth } from "@/auth";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";
import { toProviderBaseUrl } from "@/lib/aiProvider";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText } from "ai";
import { NextResponse } from "next/server";

// Short, single-shot AI commentary for one insight tile — deliberately not
// the full chat agent (no tool loop, no streaming): this just needs one
// sentence reacting to a value that's already computed, cheap and fast.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "not authenticated" }, { status: 401 });
  }
  const userId = session.user.email;
  const { title, value, formula, metrics } = await req.json();

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  const settings = await convex.query(api.settings.getWithKey, { userId });
  if (!settings.aiInsightsEnabled || !settings.aiApiKey) {
    return NextResponse.json({ error: "AI insights not enabled" }, { status: 400 });
  }

  const provider = createOpenAICompatible({
    name: "pulse-ai",
    apiKey: settings.aiApiKey,
    baseURL: toProviderBaseUrl(settings.aiBaseUrl),
  });

  const { text } = await generateText({
    model: provider(settings.aiModel),
    system:
      "You are a terse health-instrument coach annotating a single computed metric on a dashboard. Respond with exactly one short sentence (under 25 words), no preamble, reacting to today's value in light of the user's actual biometrics. Be specific, not generic.",
    prompt: `Metric: ${title}\nToday's value: ${value}\nHow it's computed: ${formula}\nToday's biometrics: ${JSON.stringify(metrics)}`,
  });

  return NextResponse.json({ note: text.trim() });
}
