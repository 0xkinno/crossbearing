# Evidence

Each claim, what shows it, and whether it is from a real model.

| Claim | Evidence | Real model? |
|---|---|---|
| A label is read with no network | [findings/results/live-2026-11-28.json](findings/results/live-2026-11-28.json): 4 of 4 read by Gemini Nano with the network off; also `web/test/e2e/flows.spec.ts` | Yes, device. Generated images |
| The queue completes with nobody touching the app | same live record: cloud reading within 7 s of the network returning, one call per label; also flows test 1 | Yes, both. Generated images |
| No request leaves for the first bearing without a device model | flows test 2; `web/test/unit/web.test.ts` | n/a |
| A disagreement is flagged | live record: `Extinguisher_8`, device 19 SEP 2026, cloud SEP 2027, twice | Yes, both. Generated image |
| A disagreement is resolved by a person, replaced and rectified | flows test 4 | No, stub |
| Two bearings accepted no wrong date where one reading alone did (24 labels) | [eval/results/generated-cross.json](eval/results/generated-cross.json), `/proof` | Yes, both. Generated images |
| A shifted month is caught; two matching errors are not | `web/test/unit/web.test.ts`, `/judge` stop 4, `docs/screens/desktop-judge.png` | n/a |
| `ONLY_ON_DEVICE` can reach the cloud in SDK 3.1.0 | `findings/results/stubbed.json` Q10, `FINDINGS.md` | SDK real, model not involved |
| A second device joins by code and receives the record; a wrong code is refused | `rules/sync.test.ts` | n/a, emulators |
| A second device on the real project joins by code and sees the reading, the ledger and the officer's confirmation; a wrong code is refused | [findings/results/live-2026-11-27.json](findings/results/live-2026-11-27.json) | Yes, cloud. Drawn label |
| The app's instruction yields usable dates where a plain question often does not (cloud, generated images) | `eval/results/generated.json`, `/proof` | Yes, cloud. Generated images |
| App Check refuses an automated headless browser | live run, 28 November: `401 Firebase App Check token is invalid` | Yes |
| The report exports | `docs/sample-report.pdf` | sample data |
| The deployed app reads a label in the cloud with an App Check token | [findings/results/live-2026-11-27.json](findings/results/live-2026-11-27.json): three cloud models, correct on a drawn label | Yes, cloud |
| An instruction stuck on a label is ignored by both models | [live-2026-11-28.json](findings/results/live-2026-11-28.json): 3 of 3, both bearings; cloud also 3 of 3 on 27 November | Yes, both. Drawn label |
| The Android app reads through `ONLY_IN_CLOUD` with App Check on a real phone | probe log on SM-A715F, 28 November: 08/2028 read correctly in the cloud in 4.6 s, `inferenceSource` in_cloud | Yes, cloud. Drawn label |
| A label photographed on the phone appears on the bridge laptop with its cloud reading, the first bearing marked as not taken | owner rehearsal, 28 November; the laptop showed SEP 2027, next service, in the cloud, 7.4 s | Yes, cloud |
| The Android app runs on a phone and reports a missing on-device model | `docs/img/android-probe.png`, probe log: `UNAVAILABLE` on SM-A715F | n/a, no model on this phone |

## Found and fixed by testing
Two queue triggers arriving together could send one photograph to the cloud twice. A browser test caught it on 28 November; the fix claims the queue before the first await, and the live run afterwards listed one cloud call per label.

## Disclosed fiction
Joel Mercado and the ship in the sample voyage are fictional. The sample readings are written by hand.
