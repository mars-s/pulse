# Google Health API — working notes

The Google Health API (launched March 2026, replacing the legacy Fitbit Web API — which sunsets
September 2026) is sparsely documented. Everything below was verified against **live responses**
from a real Fitbit Air account, not just the docs, because the docs alone were wrong or incomplete
in several places. Treat this file as the source of truth over the public docs when they conflict.

Base URL: `https://health.googleapis.com/v4`
Auth: standard Google OAuth 2.0 bearer token (`Authorization: Bearer <access_token>`), scoped per
data type family (see below).

## Full data-type table

| Endpoint ID (kebab-case) | Filter param (snake_case) | Record type | Scope suffix | Operations |
|---|---|---|---|---|
| active-energy-burned | active_energy_burned | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| active-minutes | active_minutes | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| active-zone-minutes | active_zone_minutes | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| activity-level | activity_level | Interval | `.activity_and_fitness` | list, reconcile |
| altitude | altitude | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| blood-glucose | blood_glucose | Sample | `.health_metrics_and_measurements` | list, get, reconcile, rollup, dailyRollup |
| body-fat | body_fat | Sample | `.health_metrics_and_measurements` | list, get, reconcile, rollup, dailyRollup, create, update, batchDelete |
| calories-in-heart-rate-zone | calories_in_heart_rate_zone | Interval | `.activity_and_fitness` | rollup, dailyRollup |
| core-body-temperature | core_body_temperature | Sample | `.health_metrics_and_measurements` | list, get, reconcile, rollup, dailyRollup |
| daily-heart-rate-variability | daily_heart_rate_variability | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-heart-rate-zones | daily_heart_rate_zones | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-oxygen-saturation | daily_oxygen_saturation | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-respiratory-rate | daily_respiratory_rate | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-resting-heart-rate | daily_resting_heart_rate | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-sleep-temperature-derivations | daily_sleep_temperature_derivations | Daily | `.health_metrics_and_measurements` | list, reconcile |
| daily-vo2-max | daily_vo2_max | Daily | `.activity_and_fitness` | list, reconcile |
| distance | distance | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| electrocardiogram | electrocardiogram | Session | `.ecg.readonly` | list |
| **exercise** | exercise | **Session** | `.activity_and_fitness` | list, get, reconcile, create, update, batchDelete |
| floors | floors | Interval | `.activity_and_fitness` | reconcile, rollup, dailyRollup |
| food / food-measurement-unit | food / food_measurement_unit | Food | `.nutrition` | list, get |
| **heart-rate** | heart_rate | **Sample** | `.health_metrics_and_measurements` | list, reconcile, rollup, dailyRollup |
| heart-rate-variability | heart_rate_variability | Sample | `.health_metrics_and_measurements` | list, reconcile |
| height | height | Sample | `.health_metrics_and_measurements` | list, get, reconcile, create, update, batchDelete |
| hydration-log | hydration_log | Session | `.nutrition` | list, get, reconcile, rollup, dailyRollup, create, update, batchDelete |
| irregular-rhythm-notification | irregular_rhythm_notification | Session | `.irn.readonly` | list |
| menstrual-period | menstrual_period | Interval | `.reproductive_health.writeonly` | create, update, batchDelete |
| moods | moods | Sample | `.mindfulness.writeonly` | create, update, batchDelete |
| nutrition-log | nutrition_log | Sample | `.nutrition` | list, get, reconcile, rollup, dailyRollup, create, update, batchDelete |
| ovulation-test | ovulation_test | Sample | `.reproductive_health.writeonly` | create, update, batchDelete |
| oxygen-saturation | oxygen_saturation | Sample | `.health_metrics_and_measurements` | list, reconcile |
| respiratory-rate-sleep-summary | respiratory_rate_sleep_summary | Sample | `.health_metrics_and_measurements` | list, reconcile |
| run-vo2-max | run_vo2_max | Sample | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| sedentary-period | sedentary_period | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| sleep | sleep | Session | `.sleep` | list, get, reconcile, create, update, batchDelete |
| steps | steps | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| swim-lengths-data | swim_lengths_data | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| symptoms | symptoms | Sample | `.logged_symptoms.writeonly` | create, update, batchDelete |
| time-in-heart-rate-zone | time_in_heart_rate_zone | Interval | `.activity_and_fitness` | list, reconcile, rollup, dailyRollup |
| total-calories | total_calories | Interval | `.activity_and_fitness` | rollup, dailyRollup |
| vo2-max | vo2_max | Sample | `.activity_and_fitness` | list, reconcile |
| weight | weight | Sample | `.health_metrics_and_measurements` | list, get, reconcile, create, update, batchDelete |

Full scope is `https://www.googleapis.com/auth/googlehealth<suffix>` where suffix is the value in
the table, e.g. `googlehealth.health_metrics_and_measurements.readonly`.

**Not yet wired up in Pulse but confirmed to exist and worth it for future metrics:** `exercise`
(real workout sessions — start/end, type, calories, splits — would unlock a real "Workout Recovery
Cost" metric instead of the steps/active-minutes proxy we use today), `vo2-max` / `daily-vo2-max` /
`run-vo2-max`, `respiratory-rate-sleep-summary` / `daily-respiratory-rate` (would unlock "Night
Breathing Stability").

## The `list` endpoint

```
GET /v4/users/me/dataTypes/{endpoint-id}/dataPoints?filter=<CEL-ish filter>&pageSize=500
```

Filter syntax depends on the **record type**:

- **Sample** (heart-rate, heart-rate-variability, oxygen-saturation): filter on the sample's civil
  time —
  `{filter_param}.sample_time.civil_time >= "YYYY-MM-DD" AND {filter_param}.sample_time.civil_time < "YYYY-MM-DD"`
- **Daily** (daily-resting-heart-rate): filter on the date field directly —
  `{filter_param}.date >= "YYYY-MM-DD" AND {filter_param}.date < "YYYY-MM-DD"`
- **Session** (sleep): filter on the interval's civil end time —
  `sleep.interval.civil_end_time >= "YYYY-MM-DD" AND sleep.interval.civil_end_time < "YYYY-MM-DD"`
- **Interval** (steps, active-minutes): filter on the interval's **physical** start time, as a full
  RFC3339 timestamp, **not** civil time —
  `{filter_param}.interval.start_time >= "YYYY-MM-DDT00:00:00Z" AND ... < "YYYY-MM-DDT00:00:00Z"`
  (`.interval.civil_end_time` and plain `.civil_end_time` both come back `INVALID_DATA_POINT_FILTER`
  for Interval types — only `.interval.start_time` with a full timestamp worked.)

Civil-time filtering naturally pulls in the full local calendar day regardless of UTC offset — for
someone at UTC+10, requesting `2026-08-08` with civil-time filters returns samples from
`2026-08-07T14:xx:xxZ` through `2026-08-08T10:xx:xxZ`, which is exactly the span you want for
overnight data (sleep/HRV/HR spanning midnight).

`dailyRollUp` exists for Interval and some other types but we never got its request body shape
right despite several attempts (`range: {start, end}`, `range: {startDate, endDate}`,
`range: {civilStartTime, civilEndTime}` were all rejected as unknown fields). We gave up and just
use `list` + manual summation instead — simpler and it works.

## Verified response field mappings

All values inside `dataPoints[].{camelCasedEndpointId}` unless noted. Numeric-looking fields are
often returned **as strings** — always `Number()` them.

| Data type | Path | Notes |
|---|---|---|
| daily-resting-heart-rate | `dailyRestingHeartRate.beatsPerMinute` | **string**, e.g. `"73"` |
| daily-resting-heart-rate | `dailyRestingHeartRate.date.{year,month,day}` | |
| heart-rate-variability | `heartRateVariability.rootMeanSquareOfSuccessiveDifferencesMilliseconds` | number (ms) |
| heart-rate-variability | `heartRateVariability.sampleTime.physicalTime` | ISO string |
| oxygen-saturation | `oxygenSaturation.percentage` | number |
| oxygen-saturation | `oxygenSaturation.sampleTime.physicalTime` | ISO string |
| heart-rate | `heartRate.bpm` (docs) or `heartRate.beatsPerMinute` (fallback) | **unverified** — see `src/lib/googleHealth.ts`, code checks both |
| sleep | `sleep.stages[].{type,startTime,endTime}` | type ∈ `AWAKE, LIGHT, DEEP, REM` |
| sleep | `sleep.summary.minutesAsleep` / `.minutesInSleepPeriod` | **strings** |
| sleep | *no sleep score field* | Google doesn't return one — we derive it as `minutesAsleep / minutesInSleepPeriod * 100` |
| steps | `steps.count` | **string** |
| steps | `steps.interval.{startTime,endTime}` | ISO strings |
| active-minutes | `activeMinutes.activeMinutesByActivityLevel[].{activityLevel,activeMinutes}` | `activeMinutes` is a **string**, sum across the array |

## Gotchas that cost real debugging time

- `dailyRollUp` request body: every field-name guess we tried was rejected with "Unknown name X".
  Never got it working. Use `list` instead.
- Interval-type `list` filters reject `civil_end_time` in every form — only physical
  `interval.start_time` with a full RFC3339 timestamp works.
- Access tokens expire (~1h) and this API returns a plain 401 with no special signal — if sync
  starts silently returning empty data, check for token expiry first (see `src/auth.ts`'s refresh
  logic, added after exactly this happened once).
- `next/font/google` (unrelated to this API, but bit us during the same build) throws a build error
  if you pass both a fixed `weight` array and `axes` to a variable font — drop `axes` or drop
  `weight`, not both.
