import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  dailyMetrics: defineTable({
    userId: v.string(),
    date: v.string(), // YYYY-MM-DD
    restingHeartRate: v.optional(v.number()),
    hrv: v.optional(v.number()),
    spo2: v.optional(v.number()),
    sleepScore: v.optional(v.number()),
    sleepMinutes: v.optional(v.number()),
    steps: v.optional(v.number()),
    activeMinutes: v.optional(v.number()),
    respiratoryRate: v.optional(v.number()),
    skinTempDeviation: v.optional(v.number()),
    hrvSeries: v.optional(v.array(v.object({ t: v.string(), v: v.number() }))),
    spo2Series: v.optional(v.array(v.object({ t: v.string(), v: v.number() }))),
    heartRateSeries: v.optional(v.array(v.object({ t: v.string(), v: v.number() }))),
    sleepStages: v.optional(
      v.array(v.object({ type: v.string(), startTime: v.string(), endTime: v.string() }))
    ),
    sleepSessions: v.optional(
      v.array(
        v.object({
          label: v.string(),
          stages: v.array(v.object({ type: v.string(), startTime: v.string(), endTime: v.string() })),
          startTime: v.string(),
          endTime: v.string(),
          minutesAsleep: v.optional(v.number()),
          minutesInPeriod: v.optional(v.number()),
          sleepScore: v.optional(v.number()),
        })
      )
    ),
    stepsHourly: v.optional(v.array(v.object({ hour: v.number(), count: v.number() }))),
  }).index("by_user_date", ["userId", "date"]),

  settings: defineTable({
    userId: v.string(),
    aiApiKey: v.optional(v.string()),
    aiBaseUrl: v.optional(v.string()),
    aiModel: v.optional(v.string()),
    aiInsightsEnabled: v.optional(v.boolean()),
  }).index("by_user", ["userId"]),
});
