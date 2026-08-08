import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const upsertDay = mutation({
  args: {
    userId: v.string(),
    date: v.string(),
    restingHeartRate: v.optional(v.number()),
    hrv: v.optional(v.number()),
    spo2: v.optional(v.number()),
    sleepScore: v.optional(v.number()),
    sleepMinutes: v.optional(v.number()),
    steps: v.optional(v.number()),
    activeMinutes: v.optional(v.number()),
    hrvSeries: v.optional(v.array(v.object({ t: v.string(), v: v.number() }))),
    spo2Series: v.optional(v.array(v.object({ t: v.string(), v: v.number() }))),
    sleepStages: v.optional(
      v.array(v.object({ type: v.string(), startTime: v.string(), endTime: v.string() }))
    ),
    stepsHourly: v.optional(v.array(v.object({ hour: v.number(), count: v.number() }))),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("dailyMetrics")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("date", args.date)
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, args);
    } else {
      await ctx.db.insert("dailyMetrics", args);
    }
  },
});

export const saveAiInsight = mutation({
  args: { userId: v.string(), date: v.string(), aiSummary: v.string(), aiTip: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("dailyMetrics")
      .withIndex("by_user_date", (q) => q.eq("userId", args.userId).eq("date", args.date))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { aiSummary: args.aiSummary, aiTip: args.aiTip });
    }
  },
});

export const recent = query({
  args: { userId: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("dailyMetrics")
      .withIndex("by_user_date", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(args.days);
    return rows.reverse();
  },
});
