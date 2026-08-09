@AGENTS.md

# Pulse — project conventions

Full history, rationale, and open threads live in [docs/HANDOFF.md](docs/HANDOFF.md) — read that
before any non-trivial change. This section is the fast-load summary so a fresh session doesn't
have to open it just to avoid an already-settled mistake.

## Design system quick reference

- Near-black base (`#0a0a0a` → `#141414` → `#1c1c1c`), one chromatic chrome accent `--sage:
  #8a9678`, plus four **data-series-only** accents `--amber`/`--indigo`/`--teal`/`--coral` in
  `src/app/globals.css` — muted/earthy, never bright/saturated (a saturated version was tried and
  explicitly rejected as "horrendous"). Chart components read these via `var(--amber)` etc., never
  hardcoded hex — change the palette once in `globals.css`, not per-chart.
- Depth via hairline borders (`.panel`), never drop shadows.
- Fraunces (light italic) reserved *only* for the one-word state label on Spotlight cards ("Good",
  "Optimal") — never for body/UI text. Everything else is the system sans stack.
- Sleep-stage colors are an exact Apple Health palette spec (`#FF9500`/`#5AC8FA`/`#007AFF`/
  `#5856D6`) — exempt from the accent palette above, don't touch without re-confirming.
- Charts read as **rounded capsule/pill blocks sized by value**, not lines — this followed two
  rounds of the user rejecting line/area charts as boring or muddy. Gaps in time-series data (e.g.
  blood oxygen only measured overnight) should render as real empty space, not an interpolated
  line dragging across hours with no data.
- `LAG_SPRING` (spring-physics hover lag used on every chart crosshair) lives in `src/lib/motion.ts`
  — import it, don't redefine it locally.
- `Section`/`InsightTile` wrapper components live in `src/components/ui/` — reuse them for any new
  card/tile rather than inlining another `panel rounded-lg p-6` div.

## Image generation style (Higgsfield CLI, `z_image` model)

For hero-card backgrounds (`public/atmos/*.webp`) and any future card art:

- Moody atmospheric **nature photography** — mountains at dusk/dawn, aurora, gradient skies.
  Photographic, not illustrative or iconographic; never a literal depiction of the metric (no
  hearts, no literal sleep imagery).
- Desaturated and dark enough to sit behind white text at ~50–70% image opacity with a
  bottom-heavy black gradient overlay on top (see `SpotlightCard.tsx`'s gradient stops).
  Generate/crop with that overlay in mind — detail in the lower two-thirds of the frame will be
  buried under the darkest part of the gradient regardless.
- Tonal association with the metric's circadian meaning, not its literal subject: readiness→dawn
  mountains, sleep→night sky, HRV→aurora. Pick the next metric's mood the same way rather than
  defaulting to a generic "health app" stock look.
- `z_image` is the working model on the free tier (~0.15 credits/image); `gpt_image_2` needs a paid
  plan and will 403 — don't retry it blind if it fails, check the plan tier first.

## Testing

`npm test` runs Vitest over `src/lib/*.test.ts` — the derived-metric libraries (readiness,
Body Clock, Health Radar, Illness Signal, sleep fragmentation, recovery index, cutoffs, insight
copy). These are pure functions; add a test alongside any new one in `src/lib/`, following the
existing files as the pattern (plain `describe`/`it`/`expect`, no fixtures/mocking framework). UI
components are verified by hand in-browser each session, not unit-tested — that's a deliberate
scope line, not a gap to fill blindly.
