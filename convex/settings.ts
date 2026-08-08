import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const get = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    return {
      aiInsightsEnabled: row?.aiInsightsEnabled ?? false,
      hasApiKey: !!row?.openaiApiKey,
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
      openaiApiKey: row?.openaiApiKey,
    };
  },
});

export const save = mutation({
  args: {
    userId: v.string(),
    openaiApiKey: v.optional(v.string()),
    aiInsightsEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const patch: Record<string, unknown> = { aiInsightsEnabled: args.aiInsightsEnabled };
    if (args.openaiApiKey !== undefined) patch.openaiApiKey = args.openaiApiKey;
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("settings", { userId: args.userId, ...patch });
    }
  },
});
