# Reproduce it

From a clean clone, no keys. Node 24; JDK 17 for the Kotlin core and the rules emulator.

| Claim | Command | Expect |
|---|---|---|
| Core rules and dates | `npm ci` then `npm test` | all tests pass, core line coverage above 95% with `npm run coverage` |
| Security rules and voyage sync | `npm run test:rules` | 17 pass |
| App behaviour in a browser | `npx playwright install chromium firefox` then `npm run test:e2e` | all pass |
| Router findings | `npm run findings` | 12 pass in about 4 minutes; raw JSON rewritten |
| Same statuses in Kotlin | `cd android` then `./gradlew :core:test` | 3 pass |
| Numbers shown in the app | `npm run facts:check` | current |
| House style | `npm run check:copy` | holds |
| Cloud reading, two instructions | `node eval/score.ts generated eval/runs/generated-cloud-2026-11-28.json` | 23 against 10 |
| One bearing against two | `node eval/score.ts cross-generated eval/runs/generated-device-2026-11-28.json eval/runs/generated-cloud-2026-11-28.json` | 14 fixes, all correct; Nano alone 4 wrong, cloud alone 1 |
| Both models live | open `/judge` in Chrome with Gemini Nano, or `node scripts/nano_run.mjs --open` | two readings on screen |
| Photograph set | not run yet: see `EVALUATION.md` | |
