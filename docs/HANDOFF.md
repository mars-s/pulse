# Pulse — handoff / wiki

Living document. Read this first when resuming work — it's the fastest way back to full context.
Repo: https://github.com/mars-s/pulse (public). Local dev at `http://localhost:3000`.

---

## 1. What this is

A personal biometric dashboard for the **Google Fitbit Air**, pulling data via the **Google Health
API** (the March-2026 replacement for the legacy Fitbit Web API, which sunsets September 2026).
Single user, opened locally as a daily-morning-check ritual. Not a shipped product — a private
instrument. See [README.md](../README.md) for the disclaimer and setup steps, and
[GOOGLE_HEALTH_API.md](./GOOGLE_HEALTH_API.md) for everything learned about the API itself
(field mappings, filter syntax, gotchas — treat it as more reliable than the public docs).

## 2. Stack & architecture

- **Next.js App Router + TypeScript + Tailwind v4**
- **Convex, self-hosted via Docker** (`convex-backend/docker-compose.yml`) — not Convex cloud.
  Admin key lives in `.env.local` (`CONVEX_SELF_HOSTED_ADMIN_KEY`), never committed.
- **Auth.js (NextAuth v5)** — Google OAuth, scoped to three `googlehealth.*.readonly` scopes.
  `src/auth.ts` refreshes the access token proactively (added after a real bug where an expired
  token caused every sync to silently no-op — see §7).
- **motion** (Framer Motion successor) for all animation/spring physics. **Pin to `12.43.0`** —
  `13.0.0` silently broke every mount animation (elements stuck at their `initial` state, no
  console error). Do not upgrade without testing mount animations explicitly.
- **visx** for all charts (chosen over Recharts/Victory after a side-by-side comparison the user
  ran at `/charts-lab`, which still exists as a dev-only library shootout — not part of the real
  app). Every chart has spring-physics "lag" on hover — the crosshair/tooltip trails the cursor via
  `useSpring` with a shared `LAG_SPRING` constant, now extracted to **`src/lib/motion.ts`** and
  imported everywhere (`SeriesChart`, `StepsBar`, `SleepHypnogram`). `TrendChart` doesn't use it —
  it's a hover-dimmed block chart, not a crosshair chart (see §3).
- **Vercel AI SDK** (`ai`, `@ai-sdk/react`, `@ai-sdk/openai-compatible`) powers a real chat window
  (`src/components/chat/ChatWindow.tsx`) that replaced the old static one-shot "AI insight" card.
  The model has a `getHealthData` tool (`src/app/api/chat/route.ts`) that queries Convex on demand
  — recent-day trends, or full intraday detail for a specific date — rather than a fixed JSON blob
  baked into the prompt. Tool results render as real charts inline in the chat via generative UI
  (`HealthDataResultView.tsx`, reusing the same chart components as the dashboard). Any
  OpenAI-compatible endpoint works (Settings has Endpoint URL / Model / API key fields, not just
  an OpenAI key) — `src/lib/aiProvider.ts` strips a trailing `/chat/completions` from the stored
  URL since the SDK's provider wants the bare API base.
- **lucide-react** for icons.
- **Higgsfield CLI** (`higgsfield` on PATH, authenticated) for image generation — used for the
  three atmospheric hero-card backgrounds (`public/atmos/*.webp`) and the README header image.
  Free-tier workspace; `z_image` model is cheap and works, `gpt_image_2` requires a paid plan and
  will 403. See §3 for the actual visual style briefed into those generations.
- **Vitest** for tests (`npm test`). Config at `vitest.config.mts` (note the `.mts` extension —
  needed for Vite's native config loader to treat it as ESM without warnings; also pins
  `TZ=UTC` so Date-based tests are deterministic regardless of the machine running them). Tests
  live next to the code they cover (`src/lib/*.test.ts`), not in a separate `__tests__` tree.

## 3. Design system (see `src/app/globals.css`)

Redesigned three times this session, following the **impeccable** skill's process (see
`.claude/skills/impeccable` / the plugin marketplace install — gitignored, not in the repo, but
installed locally). Current direction, confirmed by the user:

- **Palette**: near-black base (`#0a0a0a` → `#141414` → `#1c1c1c`), one chromatic chrome accent
  `--sage: #8a9678`, plus four **data-series-only** colors — `--amber`, `--indigo`, `--teal`,
  `--coral` — never used for chrome/UI, only to distinguish metrics in charts/icons. **These were
  originally bright/saturated (`#ffb648`/`#6b7cff`/`#2fe6c4`/`#ff6b5e`) and got explicitly rejected
  as "horrendous" — repainted to muted/earthy tones in the same family as `--sage`** (see the git
  history around the `globals.css` color-variable block for the before/after). Every chart now
  reads these via `var(--amber)` etc. instead of hardcoded hex, specifically so this doesn't need
  redoing piecemeal again — if the palette changes, change it once in `globals.css`.
  **Gotcha**: an SVG gradient/element `id` built from a color string (e.g. `` `block-${color}` ``)
  must strip non-alphanumeric characters, not just `#` — `var(--sage)` contains parens that break
  a `url(#id)` reference if left in. See `SeriesChart.tsx`'s `gradId` construction.
- **Depth via hairline borders, never drop shadows** — `.panel` class, `border-color` shift on
  hover. This came from the user pasting Oura's actual marketing-site DESIGN.md and asking for its
  structural discipline (radii scale: 8px cards / 24px hero cards / 9999px pills) adapted to black
  instead of Oura's cream.
- **Typography**: system font stack (`-apple-system` etc., "primary Mac viewing platform" — this
  is deliberate, not a lazy fallback) for UI, **Fraunces** (light italic, `--font-serif-display`)
  reserved *only* for the one-word state label on Spotlight cards ("Good", "Optimal") — matches
  Oura's "Editorial New" headline treatment. Never use the serif for body/UI text.
- **Sleep-stage colors**: exact Apple Health system palette per user request — Awake `#FF9500`,
  REM `#5AC8FA`, Core (=Google's "LIGHT") `#007AFF`, Deep `#5856D6`. Internal type string from the
  API is still `LIGHT`; UI label is remapped to "CORE" via `STAGE_LABEL` in `SleepHypnogram.tsx`.
  **These are deliberately exempt from the palette-change above** — an explicit exact-hex spec, not
  part of the "design system" accent colors. Don't touch them in a future palette pass without
  re-confirming.
- **Charts read as "blocks," not lines.** After two rounds of user pushback on line/area charts
  ("horrendous," "boring and generic," muddy overlapping area fills), the working pattern across
  every chart is now **rounded capsule/pill blocks** sized by value, not connected paths:
  - `SeriesChart.tsx` (HRV, blood oxygen): buckets samples into the 24 local-time hours of the
    data's day; each populated hour becomes a min–max capsule. **Hours with no data are just
    empty** — this is deliberate and is what makes blood oxygen's overnight-only coverage read as
    a real gap through the day, instead of a line dragging flat across hours with no readings.
  - `TrendChart.tsx` (multi-day, multi-metric): grouped clusters of rounded blocks, one per metric
    per day, all on the shared 0–100 scale. Explicitly *not* a line/area chart — an earlier
    multi-line-with-gradient-fill version was rejected twice (once for the overlapping-fills mud,
    once for still being "horrendous" even after cleaning the fills up and going line-only).
  - `StepsBar.tsx`: already was a bar chart, kept as-is, just had a tooltip-clipping fix (clamp
    `tooltipTop` to ≥0 so it can't float above the chart into the section title).
  - `BodyClockTimeline.tsx`: monochrome-intensity bar with a texture pass — CSS
    `repeating-linear-gradient`/`radial-gradient` patterns per phase (solid for the night phase,
    diagonal/dotted/crosshatch for the rest) instead of flat opacity, still no per-phase hue.
  - **`SleepHypnogram.tsx` is the one exception** — flat per-stage-type colors (Apple palette
    above), explicitly reverted after a texture pass was tried there by mistake; the user's
    "patterned shapes" ask was actually about Body Clock, not sleep. Don't re-apply textures here
    without being asked again.
- **No flat/rainbow fills for anything abstract** where the metric has no inherent color meaning —
  monochrome intensity or pattern, not arbitrary hue (see Body Clock above).
- **Motion philosophy**: one authored entrance moment per surface, not identical stagger on every
  child (the craft-floor's specific ban). Hover/interaction physics should feel tactile — springs,
  not linear tweens, everywhere a value changes in response to user input.
- **Image generation style** (for `public/atmos/*.webp` hero backgrounds, README header): moody
  atmospheric nature photography — mountains at dusk/dawn, aurora, warm-to-cool gradient skies —
  desaturated and dark enough to sit *behind* white text at ~50-70% opacity with a bottom-heavy
  black gradient overlay (`linear-gradient(180deg, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.75) 40%,
  rgba(10,10,10,0.98) 75%)` in `SpotlightCard.tsx`). Not literal/illustrative of the metric (no
  "hrv.webp" contains a literal heart) — purely tonal/emotional backdrop matching the metric's
  circadian association (readiness→dawn mountains, sleep→night sky, HRV→aurora). Keep new card
  backgrounds in this same photographic-not-illustrative, dark-enough-for-text-overlay register if
  more get generated for "upgraded" cards.

### Known Tailwind v4 / motion interaction bug (fixed once, watch for recurrence)

Tailwind v4 renders utility colors like `bg-white/10` as `oklab()`. `motion`/framer cannot
interpolate `oklab()` → `rgba()` in a `whileHover` transition — it throws a console warning and the
animation silently no-ops. Fix: never mix a Tailwind color utility as the "from" state with an
inline `rgba()`/`hex` "to" state in the same animated property. Set both ends via inline style
(see `SpotlightCard.tsx`'s close button `initial={{ background: "rgba(...)" }}`).

### Known Turbopack dev-server gotcha

Colocating two client components that reference each other in the same file (e.g. a base component
and a wrapper that uses it, both exported from one `.tsx`) can produce a phantom
`ReferenceError: X is not defined` at runtime that **only shows up in the browser console, not in
`tsc` or the terminal**, and survives a full dev-server restart + `.next` cache wipe. The fix that
actually worked: split them into separate files with a normal cross-file import
(`SleepHypnogram.tsx` + `SleepSessionTabs.tsx` is the resolved example). If you hit an inexplicable
"X is not defined" for a symbol that's clearly defined in the same file, don't waste time on cache
invalidation — just split the file.

Also: `read_console_messages`-style tooling in this environment appears to **accumulate stale
errors across navigations** rather than reflecting only the current page load — don't trust it
alone to confirm a fix landed. Cross-check against a fresh `document.querySelector('nextjs-portal')`
shadow-root inspection or just re-verify the actual rendered output.

## 4. Data model (Convex — `convex/schema.ts`)

`dailyMetrics` table, indexed `by_user_date`. One row per `(userId, date)`. Scalar daily aggregates
(restingHeartRate, hrv, spo2, sleepScore, sleepMinutes, steps, activeMinutes, **respiratoryRate,
skinTempDeviation** — added for the Illness Signal feature, field-name-unverified against a live
sync, see the `ponytail:` comment in `googleHealth.ts`) plus full intraday series (hrvSeries,
spo2Series, heartRateSeries, sleepStages, stepsHourly) and **`sleepSessions`** (shipped — see §6).
`aiSummary`/`aiTip` were **removed** along with the old static insight card (§2) — the chat window
doesn't cache a single daily summary, it's conversational.

`settings` table, indexed `by_user`. **Renamed from the OpenAI-specific shape**: `aiApiKey`,
`aiBaseUrl` (defaults to OpenAI's endpoint if unset), `aiModel` (defaults to `gpt-4o-mini`),
`aiInsightsEnabled`. `settings.get` strips the key before returning to the browser; only
`settings.getWithKey`, called server-side from `/api/chat`, ever reads it back.

`convex/admin.ts` has an `allDays` query with no auth check — deliberate, for local
`node -e` introspection during development. Fine for a single-user local app; would need removing
before any multi-user or public deployment.

## 5. Derived-metric libraries (`src/lib/`)

All pure functions, all take the stored data shape (not raw API responses) as input. **All now
have Vitest coverage** (`src/lib/*.test.ts`, run with `npm test`) — see §8, this used to be a gap.

| File | Computes | Depends on |
|---|---|---|
| `recommendations.ts` | Readiness score, caffeine cutoff (legacy single-value version), recommended work hours, break cadence | today's hrv/rhr/sleepScore/sleepMinutes |
| `insights.ts` | `baselineAverage`, `compareLine` ("12% higher than usual"), `stateWord` | history array |
| `bodyClock.ts` | Circular-mean bedtime/wake time across nights, 5-phase timeline (night/morning-light/focus-peak/exercise/wind-down) | `history[].sleepStages` |
| `cutoffs.ts` | Extends caffeine cutoff into workout cutoff, wind-down start, nap cutoff | `bodyClock` output + low-sleep flag |
| `healthRadar.ts` | Z-score anomaly flag per vital (RHR/HRV/SpO2) vs. personal baseline, needs ≥3 prior nights; when it doesn't have enough, says exactly how many more days each vital needs instead of a generic message | today + priorDays |
| `illnessSignal.ts` | Composite "coming down with something" z-score across RHR/HRV/SpO2/respiratory-rate/skin-temp, `clear`/`watch`/`elevated` state, plus a rising/falling/steady **trend** over the last few days. Never returns `null` — mirrors Health Radar's "days needed" convention so the section always renders | today + full history |
| `sleepFragmentation.ts` | Awake-minutes + disruption count from stage list (excludes first AWAKE stage as onset latency, not a disruption) | `today.sleepStages` |
| `recoveryIndex.ts` | Overnight HR nadir (rolling-median smoothed) → settling time → recovery minutes | `heartRateSeries` + `sleepStages` — **field mapping still unverified against a live sync, see §8** |

All carry a `// ponytail:` comment where the underlying model is a heuristic, not validated
physiology — intentional, per the user's explicit ask to mark deliberate simplifications.

## 6. Sleep sessions (shipped)

Google can return a main overnight sleep plus daytime naps as separate sessions for one civil day.
Fully wired end-to-end: `googleHealth.ts` classifies sessions by duration (longest = "Sleep", rest
= "Nap"/"Nap N"), Convex schema/mutation/sync-route all carry `sleepSessions`, and the Sleep card
shows the main session pinned at the top with any naps stacked below in a scrollable
(`max-h-64 overflow-y-auto`) list (`SleepSessionTabs.tsx` — despite the filename, it's no longer a
tab switcher, that was an earlier iteration; the user asked for "main sleep at top, others
scrollable below" instead). The sleep-stage legend renders once (on whichever session is currently
last visible), not once per session — an earlier version duplicated it per session.

## 7. Bugs found and fixed this session (for pattern-recognition on future ones)

- **Expired Google access token, no refresh logic** → every Health API call 401'd silently, dashboard
  showed stale/empty data with no error surfaced to the user. Fixed in `src/auth.ts`: proactive
  refresh using the stored `refresh_token` before expiry; if refresh itself fails (revoked
  consent), `session.error` is set and `/dashboard` redirects to `/?reauth=1` with a visible
  message instead of failing silently again.
- **`motion@13.0.0`** — see §2, pin to `12.43.0`.
- **Tailwind v4 `oklab()` vs. motion `rgba()`** — see §3.
- **`next/font/google` build error**: passing both a fixed `weight` array and `axes` to a variable
  font (Fraunces) throws "Axes can only be defined for variable fonts when the weight property is
  nonexistent or set to `variable`." Fixed by dropping `axes`, keeping `weight: ["300"]`.
- **Google Health API `dailyRollUp`**: every request-body field-name guess (`range: {start,end}`,
  `{startDate,endDate}`, `{civilStartTime,civilEndTime}`) was rejected. Abandoned — using `list` +
  manual client-side summation for steps/active-minutes instead. Documented in
  `GOOGLE_HEALTH_API.md` so nobody re-attempts this blind.
- **Interval-type filter syntax**: `.civil_end_time` in any form is rejected for Interval record
  types (steps, active-minutes) — only `.interval.start_time` with a full RFC3339 timestamp works,
  unlike Sample/Session types which do accept civil-time filters. Also documented in
  `GOOGLE_HEALTH_API.md`.
- **Sleep session bug** — see §6, resolved.
- **Turbopack colocated-component `ReferenceError`** — see §3, resolved by file-splitting.
- **SVG gradient `id` breaking on `var(--x)` color strings** — see §3.

## 8. Deliberate shortcuts / tech debt (the `ponytail:` comments)

Grep the codebase for `ponytail:` to find all of these inline; the notable ones:

- `recoveryIndex.ts`'s HR-value field mapping (`bpm` vs `beatsPerMinute`, in `googleHealth.ts`) is
  still unverified against a real live sync — the temporary debug logging that was in
  `src/app/api/sync/route.ts` has been removed (it was never meant to be permanent), so if you need
  to re-check the raw payload shape, add a one-off `console.log(snapshot.raw.heartRate)` back
  temporarily rather than assuming the log is still there.
- `illnessSignal.ts`'s two new Google Health data types (`daily-respiratory-rate`,
  `daily-sleep-temperature-derivations`) have **guessed field names** in `googleHealth.ts` —
  multiple candidate field names are tried in a fallback chain, none confirmed against a live
  response yet. Check `raw.respiratoryRate` / `raw.skinTemp` after a real sync.
- `healthRadar.ts` / `illnessSignal.ts` both require ≥3 prior days before flagging anything —
  correctly shows "N more days needed" below that threshold, but the actual flagging logic (z-score
  math, thresholds) has never been exercised against real flagged data with only a couple of real
  synced days so far.
- `demoData.ts` intentionally contains the user's **real** biometric readings (Aug 7–8, 2026) —
  not synthetic. This was an explicit, confirmed choice (asked directly, user said keep it) when
  making the repo public. Don't "clean this up" without re-confirming — it's not an oversight.
- ~~No test coverage anywhere~~ — **resolved**. `src/lib/*.test.ts` covers every derived-metric
  library with Vitest, including the circular-mean edge case (`bodyClock.test.ts` asserts the mean
  of `23:30`/`00:30` lands near `00:00`, not naively at noon) and the fragmentation
  onset-vs-disruption distinction. Run with `npm test`. UI components still have no test coverage
  — acceptable per the ponytail stance (UI is verified by hand in-browser each session, not a
  natural fit for unit tests here), but the pure-logic gap that mattered is closed.
- ~~`LAG_SPRING` constant duplicated across chart files~~ — **resolved**, extracted to
  `src/lib/motion.ts`.
- ~~Orphaned `AiNoteBlock.tsx`~~ — **removed** (leftover from the deleted static AI insight card,
  it was the last `set-state-in-effect` lint error; `InsightTile` now fetches its AI note from the
  expand click instead of an effect). Lint is fully green: `convex/_generated/**` is also ignored
  in `eslint.config.mjs` so codegen output can't produce warnings.
- ~~`Section`/`InsightTile` defined inline in `DashboardView.tsx`~~ — **resolved**, extracted to
  `src/components/ui/Section.tsx` / `InsightTile.tsx` so future card work can reuse them without
  digging through the dashboard file.

## 9. Feature backlog (researched, not built)

From the ChatGPT-sourced metric brainstorm the user shared, cross-referenced against the real API
schema (§ full table in `GOOGLE_HEALTH_API.md`):

**Confirmed feasible, not built**: Workout Recovery Cost (needs the `exercise` Session data type —
real workout start/end/type/calories, confirmed to exist, not fetched yet), Fitness Momentum
(`vo2-max` / `daily-vo2-max` / `run-vo2-max`, confirmed to exist). **Night Breathing Stability** is
now partially addressed — `daily-respiratory-rate` is fetched and feeds `illnessSignal.ts`'s
composite score, but there's no dedicated breathing-stability card/metric yet, and the field
mapping is unverified (see §8).

**Explicitly ruled out** (per the original ChatGPT analysis, still believed correct): Cardiovascular
Age (needs raw PPG waveform, API doesn't expose it), true sleep-apnea/AHI scoring (RingConn/Oura
have dedicated validated hardware+processing for this, don't claim it), continuous daytime HRV
stress (sample density from Fitbit Air likely too sparse vs. Apple Watch).

**Explicitly deferred** (task #14 in the session's task list, still `pending`): Body Clock's
continuous mouse-tracked lag-scrub interaction (matching `SeriesChart.tsx`'s crosshair pattern) —
the texture/pattern-fill visual pass happened, but the interaction is still the older discrete
per-segment hover, not continuous scrubbing. Not yet requested again since the pattern pass shipped.

## 10. If you're picking this up cold

Read order: this file → `GOOGLE_HEALTH_API.md` → `PRODUCT.md` (gitignored locally, has the
impeccable-skill product/brand record — check if it still exists in your working copy) →
`git log --oneline` for the actual commit history. Then `npx tsc --noEmit` and `npm test` to
confirm you're starting from a clean compile and a green test suite. Local dev: `docker compose -f
convex-backend/docker-compose.yml up -d`, `npx convex dev --once`, `npm run dev`.
