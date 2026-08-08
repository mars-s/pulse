import { query } from "./_generated/server";

// ponytail: single-user personal app, no auth needed for local introspection.
export const allDays = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("dailyMetrics").collect();
  },
});
