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
| Generated set table | `node eval/score.ts generated eval/runs/generated-cloud-2026-11-28.json` | 23 against 10 |
| Headline number | not reproducible yet: see `EVALUATION.md` | |
