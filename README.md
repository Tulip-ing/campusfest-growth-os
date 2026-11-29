# CampusFest Growth OS

CampusFest Growth OS extends the existing Lovable frontend for RISA Labs Challenge A. It treats the fictional CampusFest 2025 source and the proposed New Delhi festival as separate workspaces.

## Run locally

Use Node.js 22 or newer. On Windows run `npm.cmd ci`, then `npm.cmd run dev`. Copy `.env.example` to `.env.local` and set the project's browser-safe publishable key. The historical workspace reports when the import is unavailable. Planning writes require an authenticated session. Supabase anonymous sign-in can create one automatically for reviewers.

## Architecture and provenance

- The original workbook is a private reference. The browser reads only aggregate RPCs. SQL removes duplicate stable IDs, applies Asia/Kolkata end-of-day cutoffs, and counts distinct external people.
- Campaign attribution is first-touch. The data has no reliable demographic mix, deduplicated platform reach, causal counterfactual or exit events. Historical occupancy therefore cannot be derived.
- The New Delhi plan seeds 4,000 and 6,000 attendee forecasts, five campaign ideas and the ₹300,000 budget from the assignment strategy. Campaign edits, tasks and observations belong to the current session. Practice observations are visibly labelled SIMULATED.
- The historical evidence comparison keeps unresolved assumptions visible, including shared use of the ₹300,000 cap, the group-pass activation-cost mismatch, conditional artist funding and the distinction between daily turnout and concurrent occupancy.
- Copilot reads aggregates and session-scoped planning records through whitelisted tools. Gemini credentials stay in server-side Supabase secrets. Confirmations run in one database transaction and use stored proposals. Missing or rate-limited model configuration shows a service status.

## Private import and deployment

Run the linked migration dry run first. Apply migrations only after authorisation. For the linked CLI, use `scripts/prepare-historical-import.py` to produce a private SQL file outside the repository and import it with the authorised linked CLI. The alternative Windows script `scripts/import-historical.ps1` uses psql and the private `DATABASE_URL`. It refuses an existing historical import and rolls back if any verification check fails. Verify roles through the project and the local harness.

Set `GEMINI_API_KEY` and `GEMINI_MODEL` as Edge Function secrets after selecting a model available to the project. `GEMINI_FALLBACK_MODEL` is optional. Deploy the `copilot` function only after approval. The function verifies the caller's Supabase token.

On Vercel, add only the Vite public Supabase values and build the project. The Vercel environment chooses the Nitro Vercel adapter, which emits routes for direct navigation. Add the approved deployment domain to Supabase Auth configuration. Keep server keys out of Vercel client variables and the repository.

## Checks

- `npm.cmd run build` and `npm.cmd test`
- `npx.cmd --no-install tsc --noEmit`
- `npm.cmd exec -- tsx --test tests/backend/agent.test.ts tests/backend/experiments.test.ts tests/backend/whatif_limits.test.ts`
- `node tests/backend/postgres.mjs <private-historical-csv-directory>`

The PostgreSQL harness loads the supplied migrations into an isolated local instance, imports the CSVs, runs the historical assertions and checks session isolation and repeat approvals. It does not change Supabase.

## Linked Supabase status

Project `qgzbhqksreftpyttptyg` has all four migrations applied. The private historical import is complete. The hosted verification returned 27 PASS results, and the temporary import staging schema was removed. Historical data is already present. The import refuses an existing load.

For this import, the management API rejected the single SQL file due to request size. The successful retry used private batches with a receipt per batch, then loaded and verified all historical tables in one transaction. The checked-in PowerShell psql script is available for a private direct connection.

The Copilot Edge Function is deployed. Its unauthenticated request rejection, unsupported-metric guard, missing-model fallback, and session-scoped proposal confirmation were tested live. The project now has the server-side `GEMINI_API_KEY` and `GEMINI_MODEL` secrets configured. Its primary returned HTTP 503 during verification. `GEMINI_FALLBACK_MODEL` is set to `gemini-3.5-flash-lite`, which produced genuine Gemini responses using live historical and planning tool data.

Live browser verification covered executive figures and date changes, the analytics chart, campaign budget persistence, the planner, simulated experiment decisions, task creation and reload, Copilot, and mobile viewport width. Supabase API and PostgreSQL tests separately checked unauthenticated access, session isolation, the budget cap, and repeated approvals.

## Gemini and release checks

- Gemini requests have a per-attempt timeout and overall chat deadline. Transient errors can use the configured alternate model. If neither model responds, the app shows the service status and leaves planning records unchanged. Configuration errors and diagnostics avoid provider payloads and credential values.
- Verified the historical versus New Delhi comparison through both approved tools. Verified the campaign analysis against the live first-touch aggregate API, including the recommendation, its KPI and attribution caveat. Verified that two Gemini-generated task proposals were subject to approval, rejection, duplicate protection and session isolation.
- The Vercel build generated direct route handling. The repository and built browser assets were scanned for credential patterns. Private reference files, temporary tools and environment files remain excluded from Git.
- A GitHub push and Vercel publication require the owner's approval.
