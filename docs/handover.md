# QAnchor: Handover

* Date: 2026-12-04
* State: All four MVP phases are live at <https://qanchor.pages.dev>. Phase 3 uses a manual ChatGPT Plus workflow with local PRD import, linked test cases, coverage, and run handoff. Phase 4 adds [Demo mode](https://qanchor.pages.dev/demo), shipped in #108 (`f5c987a`). It uses prepared data and keeps the simulation in its own tab. English and Bahasa Indonesia shipped in #111 (production build `8b7d514`). The language preference also applies to checklists, Demo mode, and new ChatGPT prompts.

## Where things are

| Need | Look in |
| --- | --- |
| What the product does and why | `docs/prd.md` (requirements with US-, FR-, NFR-, EC- IDs) |
| How it looks and behaves | `docs/design.md` (screens S-xx, journeys J-xx) |
| How it is built | `docs/architecture.md` (storage schema, network endpoints, workers) |
| Every task and its status | `docs/plan.md` (Phase 4 is milestone M9; language verification is T-091) |
| Why something is the way it is | `docs/decisions.md` (dated log, then ADR-001 to ADR-015) |
| Project rules for contributors | `AGENTS.md` |

Code layout under `src/lib`: `core` holds pure logic (chains, dummy data, QA rules), `storage` the IndexedDB layer and backup, `net` the RPC and REST clients, `workers` the Web Workers for heavy work, `tools/<tool>` each tool's UI, and `ui` the shared components (all states on `/components`). Pages are in `src/routes`. Imports use `#lib/*`.

## Run and check locally

Node version from `.nvmrc`. After `npm install`:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run lint` | Prettier and ESLint |
| `npm run check` | svelte-check (types) |
| `npm test` | Vitest unit tests |
| `npm run build` then `npm run size` | Static build and the bundle budget (initial JS <= 80 KB gzip) |
| `npm run test:e2e` | Playwright in Chromium, Firefox, and WebKit, with axe scans. Builds and serves the app itself; install browsers once with `npx playwright install chromium firefox webkit` |

If local worktrees under `.claude/` interfere with lint, check repo files with `git ls-files -z --cached --others --exclude-standard | xargs -0 ./node_modules/.bin/prettier --check --ignore-unknown` and `./node_modules/.bin/eslint . --ignore-pattern '.claude/**'`.

## CI and deploy

* GitHub Actions on every PR: one job for lint, typecheck, unit, build, and bundle size, and one E2E job per browser. Cloudflare Pages adds a preview deployment per PR.
* Every merge to `main` deploys to production. Cloudflare does not wait for CI, so merge only when CI is green.
* Firefox retries a failed test once in CI (decision T-023); Chromium and WebKit never retry. A test that passes on its retry shows as flaky in the run summary: treat a new one as a bug to look at, not noise.

## E2E state and rules

* Firefox axe crashes and Firefox download-name flakes were addressed on 2026-11-29. PR #108 exposed an intermittent WebKit failure in the reduced-motion Tx lookup test. The trace showed the Ethereum default after the test selected Sepolia before hydration. Five local repeats and a rerun of the same CI commit passed. Track it separately if it recurs.
* Before an axe scan, wait with `toHaveCount(1)`, not `toBeVisible()` or `toBeEnabled()`: those make Playwright's Firefox crash during the scan (`scanA11y` in `tests/e2e/helpers.ts` says why).
* Read a downloaded file's name with `savedNames()` or `download.suggestedFilename()`, never from the saved path: Firefox renames a repeated download to `name-1.ext`.
* Seed data through the helpers in `tests/e2e/helpers.ts` (`putRecords`, `seedCases`, `testCase`, `testRun`, …) instead of clicking through the UI.
* Locally on macOS, about 20 keyboard-only tests fail in WebKit unless System Settings > Keyboard > Keyboard navigation is on. CI on Linux is unaffected.

## Open owner actions

From `docs/plan.md`, "Owner actions":

* Review the checklist content (T-032); it merged without that review.
* Open the explorer transaction pages and the two faucet pages by hand (T-035); automation stops at their bot check.
* In a real Chrome, try Download all on a bug report with two or more screenshots and record whether every file is saved and whether Chrome asks to allow automatic downloads (T-057, T-065).

Still unverified: the Jira wiki markup escaping rules (decision T-058), because no Jira Server or Data Center was available to test them.

## Next

The MVP and both languages are live. See [T-091's localization verification](decisions.md#2026-12-04-t-091-localization-release-verification) and [T-088's Phase 4 baseline](decisions.md#2026-12-03-t-088-phase-4-release-verification). The owner can continue manual acceptance and report independent bugs or improvements.

T-092 adds two learning guides and contextual links for the six Blockchain tools. After merge, match the production footer to the merge SHA. Open both guides from Learn, follow a How to use link from a tool with input already filled in, and complete the 50 USDT exercise through its simulated bug report. Confirm the Bahasa Indonesia guide and links in a fresh browser profile.

To repeat the localization smoke test, confirm the latest `main` SHA in the deployed footer. In a fresh profile, choose **Settings → Language → Bahasa Indonesia**, reload, open the Withdrawal checklist, then use the 50 USDT boundary case in [Demo mode](https://qanchor.pages.dev/demo) to produce a simulated bug report. Switch back to English. Use synthetic records in an isolated browser profile for backup checks.
