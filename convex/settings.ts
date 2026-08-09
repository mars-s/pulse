import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const DEFAULT_BASE_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4o-mini";

export const get = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    return {
      aiInsightsEnabled: row?.aiInsightsEnabled ?? false,
      hasApiKey: !!row?.aiApiKey,
      aiBaseUrl: row?.aiBaseUrl ?? DEFAULT_BASE_URL,
      aiModel: row?.aiModel ?? DEFAULT_MODEL,
    };
  },
});

// Server-only: returns the raw key. Only ever called from Next.js API routes,
// never from a client component.
export const getWithKey = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    return {
      aiInsightsEnabled: row?.aiInsightsEnabled ?? false,
      aiApiKey: row?.aiApiKey,
      aiBaseUrl: row?.aiBaseUrl ?? DEFAULT_BASE_URL,
      aiModel: row?.aiModel ?? DEFAULT_MODEL,
    };
  },
});

export const save = mutation({
  args: {
    userId: v.string(),
    aiApiKey: v.optional(v.string()),
    aiBaseUrl: v.optional(v.string()),
    aiModel: v.optional(v.string()),
    aiInsightsEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const patch: Record<string, unknown> = { aiInsightsEnabled: args.aiInsightsEnabled };
    if (args.aiApiKey !== undefined) patch.aiApiKey = args.aiApiKey;
    if (args.aiBaseUrl !== undefined) patch.aiBaseUrl = args.aiBaseUrl;
    if (args.aiModel !== undefined) patch.aiModel = args.aiModel;
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("settings", { userId: args.userId, ...patch });
    }
  },
});
