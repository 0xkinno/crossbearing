# Evidence

Each claim, what shows it, and whether it is from a real model.

| Claim | Evidence | Real model? |
|---|---|---|
| A label is read with no network | `web/test/e2e/flows.spec.ts`, first test | No, stub |
| The queue completes with nobody touching the app | same test: after the network returns, one cloud request, then a fix | No, stub and intercepted |
| No request leaves for the first bearing without a device model | flows test 2; `web/test/unit/web.test.ts` | n/a |
| A disagreement is flagged, resolved by a person, replaced and rectified | flows test 4 | No, stub |
| A shifted month is caught; two matching errors are not | `web/test/unit/web.test.ts`, `/judge` stop 4, `docs/screens/desktop-judge.png` | n/a |
| `ONLY_ON_DEVICE` can reach the cloud in SDK 3.1.0 | `findings/results/stubbed.json` Q10, `FINDINGS.md` | SDK real, model not involved |
| A second device joins by code and receives the record; a wrong code is refused | `rules/sync.test.ts` | n/a, emulators |
| The report exports | `docs/sample-report.pdf` | sample data |
| An instruction written on a label is ignored | NOT RUN: the trap label is on `/judge` stop 2 | pending |
| Offline read, unattended run, cocked hat and injection on a real project | NOT RUN | pending |
| Android run on a phone | NOT RUN | pending |

## Disclosed fiction
Joel Mercado and the ship in the sample voyage are fictional. The sample readings are written by hand.
