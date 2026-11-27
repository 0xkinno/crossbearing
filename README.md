# Crossbearing

[![Live](https://img.shields.io/badge/live-crossbearing--46ce2.web.app-147A82)](https://crossbearing-46ce2.web.app)
[![Tests](https://github.com/0xkinno/crossbearing/actions/workflows/ci.yml/badge.svg)](https://github.com/0xkinno/crossbearing/actions/workflows/ci.yml)
[![License Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-0E1B2B)](LICENSE)

**Two readings of every safety label, one on the phone and one in the cloud. Only the date where they cross is trusted.**

![The Crossbearing landing page: "A fix needs two bearings", with six drawn equipment labels below](docs/hero.png)

Joel Mercado, a fictional third officer, has 40 hours before his ship reaches Rotterdam, a few hundred safety labels to check, and no signal on deck. He photographs each label: Gemini Nano reads it on the phone at once, and Gemini in the cloud reads the same photo again when the link returns. Code trusts a date only where both readings match; he looks again at the rest, replaces what has expired, and sends the pre-arrival report.

| | |
|---|---|
| Live app | https://crossbearing-46ce2.web.app |
| For judges | https://crossbearing-46ce2.web.app/judge, and [JUDGE.md](JUDGE.md) |
| Video | not yet recorded |
| Android | debug APK built from `android/` |
| Platforms | Web (Chrome), Android |
| Built with | `firebase` 13.4.0, `firebase-ai` 18.2.0, Gemini Nano, Gemini, App Check, Firestore, Remote Config, Authentication, Hosting |

| Voyage board | A fix |
|---|---|
| ![Voyage board with arrival countdown and item statuses](docs/img/voyage.png) | ![An item where both readings cross](docs/img/fix.png) |
| **Cocked hat** | **Pre-arrival report** |
| ![An item where the readings disagree](docs/img/cocked-hat.png) | ![The report with counts and port state control codes](docs/img/report.png) |

Screenshots are of the app running locally on the sample voyage, whose readings are written by hand.

## The problem

Joel is on the boat deck. The arrival is the day after tomorrow. He reads a service sticker, moves to the next, reads a flare canister under a torch. The satellite link, when it is there, crawls. A month read wrong is a month nobody checks again until an inspector does.

| What is true | Source |
|---|---|
| 16,474 inspections and 688 detentions in the Paris MoU region in 2025 | [Paris MoU Annual Report 2025](https://parismou.org/download/paris-mou-annual-report-2025/), page 11 |
| Survival equipment past its expiry date must be replaced at the annual inspection | [46 CFR 199.190(f)](https://www.ecfr.gov/current/title-46/chapter-I/subchapter-W/part-199/subpart-C/section-199.190) |
| Inspectors record findings against fixed codes such as 07110, 11108 and 11116 | [Paris MoU deficiency codes](https://parismou.org/download/2556/) |

## The solution

1. **First bearing, on deck.** The phone reads the label with no signal.
2. **Second bearing, when the link allows.** The same photo is read again in the cloud, from a queue that shows the bytes before sending.
3. **Code compares.** Same month and same meaning: a fix, checked against the arrival date and the item rule. Anything else: look again.
4. **Joel finishes it.** He types what the real label says, replaces what is expired, photographs the spare and sends the report.

Joel frames, looks, replaces and signs. What always reaches him: disagreements, unreadable labels, expired items and items that lapse before arrival. Valid fixes never interrupt him.

## Try it in 2 minutes

1. Open [https://crossbearing-46ce2.web.app/judge](https://crossbearing-46ce2.web.app/judge), or run `npm ci` then `npm run dev`.
2. Stop 1: a voyage of 18 items already decided.
3. Stop 4: press **Shift the phone's month** and watch the fix become a cocked hat. Press **Make both wrong the same way**: this is the one case two bearings cannot catch.
4. Stop 3: photograph the fire extinguisher nearest you.
5. Press **Guided tour**.

## How it works

```mermaid
flowchart LR
  P[Officer frames a label<br/>photo stays on the phone] --> J[Re-encode to JPEG]
  J -->|ONLY_ON_DEVICE| N[Gemini Nano<br/>first bearing]
  J --> Q[(Queue on device)]
  Q -->|link check passes<br/>ONLY_IN_CLOUD| G[Gemini in the cloud<br/>second bearing]
  N --> C{Code: do the<br/>bearings cross?}
  G --> C
  C -->|same month and role| F[Fix<br/>rule applied, arrival checked]
  C -->|disagree| H[Cocked hat<br/>officer looks again]
  H --> O[Officer confirms date]
  F --> R{Expired or lapses<br/>before arrival?}
  R -->|yes| X[Officer replaces item<br/>new photo, new fix]
  R -->|no| D[Ready]
  X --> D
  O --> D
  D --> Rep[Pre-arrival report<br/>Paris MoU codes, PDF]
  N -. inferenceSource .-> L[(Firestore: readings,<br/>ledger, counters)]
  G -. inferenceSource .-> L
```

```
      device bearing                          device bearing
            \                                       \      /
             \  cloud bearing                        \    /
              \   /                                   \  /\
               \ /                                     \/__\   a cocked hat:
                o   the fix: trust the date            /    \  look again
               / \                                    /      \
                                                         cloud bearing
```

```mermaid
flowchart TD
  A[Photograph label] --> B{Both read it?}
  B -->|same| C{In date at arrival?}
  B -->|differ or unreadable| D[Look at the label and enter it] --> C
  C -->|yes| E[On the report as ready]
  C -->|no| F[Replace from spares] --> A
  E --> G[Sign and send]
```

## Each Firebase AI Logic mode, and why

| Moment | Mode | Why |
|---|---|---|
| First bearing | `ONLY_ON_DEVICE` | No signal on deck, free, instant. Without a ready model it is skipped and said so, never sent elsewhere |
| Second bearing | `ONLY_IN_CLOUD` | A different, larger model gives an independent reading, from a queue |
| Report sentence (text only) | `PREFER_IN_CLOUD` with a timeout | Better wording online; a timeout is caught and the device model is called explicitly |
| Item class hint (text only) | `PREFER_ON_DEVICE` | Harmless either way |

`inferenceSource` is recorded on every call. A bearing answered by the wrong brain is discarded.

| Piece | File |
|---|---|
| Both bearings | [web/src/ai/bearings.ts](web/src/ai/bearings.ts), [Bearings.kt](android/app/src/main/java/app/crossbearing/Bearings.kt) |
| Queue, ledger, wording | [web/src/lib/actions.ts](web/src/lib/actions.ts) |
| App Check, Auth, Remote Config, Firestore | [web/src/lib/firebase.ts](web/src/lib/firebase.ts), [web/src/lib/sync.ts](web/src/lib/sync.ts) |
| Rules | [firestore.rules](firestore.rules) |
| Hosting | [firebase.json](firebase.json) |

Full list with line numbers: [SDK_SURFACE.md](SDK_SURFACE.md).

## Where the intelligence is, and is not

- The models **transcribe**: the printed date line, word for word, and what the label calls it.
- **Code decides**: it parses the text, checks that the readings agree, applies the sourced item rule and compares with the arrival date. No model produces a date anyone acts on.
- **The officer authorises**: every dispute, every replacement, the signature.

## Measured

| Measure | Value |
|---|---|
| Wrong dates reaching the officer unflagged, one bearing against two | **NOT RUN** |
| Evaluation photos collected | 6 (floor 30; see [EVALUATION.md](EVALUATION.md)) |
| `ONLY_ON_DEVICE` without an on-device API, stubbed run | 1 cloud request sent, answered in the cloud |
| `PREFER_IN_CLOUD`, link never answering, default timeout | `AbortError` after 180 s, device not tried |
| Live: label with a sticker asking for another date, cloud model | read the printed date 3 times of 3 (drawn label) |
| Shared vectors, TypeScript and Kotlin | 67 date, 24 decision |

Numbers in the app come from [docs/FACTS.json](docs/FACTS.json), written by a script and checked in CI.

## What it will not do

| Refusal | Enforced in |
|---|---|
| Release a date only one model read | [core/src/fix.ts](core/src/fix.ts) |
| Treat "I cannot read it" as agreement | `core/src/fix.ts` |
| Guess day and month order | [core/src/dates.ts](core/src/dates.ts) |
| Send a photo for the first bearing | [web/src/ai/bearings.ts](web/src/ai/bearings.ts) |
| Apply an interval its source does not state | [core/src/rules.ts](core/src/rules.ts) and its test |
| Use a model sentence that adds a number | [core/src/style.ts](core/src/style.ts) |
| Change a reading after it is written | [firestore.rules](firestore.rules) |

## Judging criteria

| Criterion, in the rules' words | Where to look |
|---|---|
| "Technological Implementation: How well is the project built, and how effectively does it use Firebase AI Logic hybrid inference as part of the solution?" | Two modes on one photo, compared in code: `bearings.ts`, `fix.ts`, `FINDINGS.md`, tests |
| "Design: Does the project deliver a complete, coherent product experience, not just a technical proof of concept?" | Voyage, read, dispute, replace, report, ledger; `/judge`; [DESIGN.md](DESIGN.md) |
| "Potential Impact: Does the project make a credible, specific case for solving a real problem for a real audience, and does the solution address it based on what's demonstrated?" | [MOMENT.md](MOMENT.md), the report and its codes |
| "Quality of the Idea: Is this a creative, non-obvious use of Firebase AI Logic, and does the team show genuine understanding of the problem space?" | The two brains check each other; abstention, cocked hats and the silent-error case are first class |

## Live, labelled, not built

| | State |
|---|---|
| Web app, decision core, rules, offline shell | built and tested locally |
| Hosting, App Check, cloud bearing, Remote Config | **live**, checked 27 November on drawn labels |
| Anonymous sign in, shared voyages, join codes, counters | **live**, checked 27 November with two browsers |
| Gemini Nano readings | built, **not yet run on a real model** here |
| Android app | builds; **not yet run on a phone** |
| Sample voyage | hand written, labelled on screen |
| Fault switches | deliberate, labelled |
| iOS, real vessel use, regulatory sign off, Cloud Storage | not built |

## Notes for the Firebase team

Router behaviour reproduced against registered questions, including `ONLY_ON_DEVICE` reaching the cloud: [FINDINGS.md](FINDINGS.md).

## Run it

Without any keys:

```
npm ci
npm run dev
npm test
npm run test:rules
npx playwright install chromium firefox
npm run test:e2e
```

With your own Firebase project: copy `.env.example` to `.env` at the repository root, fill it in, then `npm run build` and `npx firebase-tools deploy`. Enable AI Logic (Gemini Developer API), Anonymous sign in, Firestore and App Check.

Android: `cd android`, add `sdk.dir` and optionally `firebase.apiKey`, `firebase.appId`, `firebase.projectId` to `local.properties`, then `./gradlew :app:assembleDebug`. `./gradlew :core:test` needs no Android SDK when `local.properties` is absent.

## Disclosures

- Built with AI coding assistants (Claude Code). New project, first commit 27 November 2026.
- The officer, the ship and the sample readings are fictional.
- Evaluation photos are from Wikimedia Commons; authors and licences are in [eval/photos/LICENSES.csv](eval/photos/LICENSES.csv).
- Training and drill use only. Not regulatory advice.

## Repository map

| Path | What |
|---|---|
| `core/` | schema, prompts, dates, rules, decision, report, style |
| `web/` | React app, probe and evaluation pages, browser tests |
| `android/` | Kotlin core and Compose deck app |
| `spec/vectors/` | shared test vectors |
| `rules/`, `firestore.rules` | security rules and their tests |
| `eval/` | photos, truth, scorer |
| `findings/` | registered router questions and results |
| `docs/` | facts, limits, test matrix, screenshots |

## Licence

[Apache-2.0](LICENSE).
