# Crossbearing

[![Live](https://img.shields.io/badge/live-crossbearing--46ce2.web.app-147A82)](https://crossbearing-46ce2.web.app)
[![Tests](https://github.com/0xkinno/crossbearing/actions/workflows/ci.yml/badge.svg)](https://github.com/0xkinno/crossbearing/actions/workflows/ci.yml)
[![Demo video](https://img.shields.io/badge/demo%20video-2%3A50-FF5A1F)](https://youtu.be/MiD5E8CiYdo)
[![License Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-0E1B2B)](LICENSE)

**Two readings of every safety label, one on the device and one in the cloud. Only the date where they cross is trusted.**

| On 24 test labels | Gemini Nano alone | Cloud alone | **Two bearings** |
|---|---|---|---|
| Wrong dates accepted | 4 | 1 | **0** |
| Labels sent to the officer | 5 | 1 | **10** |

Zero wrong dates came at a price, shown in the second row: a person looks more often. [How this was measured](#measured).

[![The Crossbearing landing page: "A fix needs two bearings", above six drawn equipment labels](docs/hero.png)](https://crossbearing-46ce2.web.app)

A navigator who takes one bearing knows a line. Two bearings on two landmarks cross at the ship's position, and if they miss, the small triangle between them says: look again. Crossbearing applies that habit to the date on a liferaft, a flare or a fire extinguisher. Gemini Nano reads the label on deck with no signal, Gemini reads the same photograph again when the link returns, and plain code decides whether the two readings meet.

| Open it | Watch it | Judge walk | Platforms | Built with |
|---|---|---|---|---|
| [crossbearing-46ce2.web.app](https://crossbearing-46ce2.web.app) | [Demo video, 2:50](https://youtu.be/MiD5E8CiYdo) | [/judge](https://crossbearing-46ce2.web.app/judge), no login | Web (Chrome) and Android ([APK](https://github.com/0xkinno/crossbearing/releases/tag/v1.0.0)) | Firebase AI Logic hybrid inference, App Check, Authentication, Firestore, Remote Config, Hosting |

[The problem](#the-problem) · [What happens](#what-happens-on-deck) · [Firebase AI Logic](#firebase-ai-logic-two-modes-one-photograph) · [Measured](#measured) · [Limitations](#limitations) · [Guarantees](#what-it-refuses-to-do) · [For judges](#for-judges) · [Run it](#run-it)

[![Gemini Nano read 19 SEP 2026 and the cloud read SEP 2027, so the app shows a cocked hat](docs/img/live-cocked-hat.png)](#measured)

<sub>A live run on the deployed app, 28 November. Gemini Nano picked up the inspection date, the cloud model picked the next service date, and neither was trusted.</sub>

| Voyage board | A fix |
|---|---|
| ![Voyage board with a countdown to the pilot and the status of each item](docs/img/voyage.png) | ![An item where the two readings cross](docs/img/fix.png) |
| **A cocked hat** | **The pre-arrival report** |
| ![An item where the readings disagree, with both verbatim strings](docs/img/cocked-hat.png) | ![The report with counts and port state control codes](docs/img/report.png) |

<sub>Screens show the sample voyage, whose readings were written by hand to display every state. The app says so on screen.</sub>

<p align="center"><img src="docs/img/android-probe.png" width="620" alt="The Android deck app on a Samsung Galaxy A71: the start screen, and the probe reporting no on-device model and a successful sign in"></p>

<sub>The Android deck app on a Galaxy A71. That phone has no on-device model, so the app says so and sends nothing in its place. Its cloud reading through Firebase AI Logic was verified on 28 November.</sub>

## The problem

Forty hours before arrival. Joel Mercado, the third officer this is built around (a persona, not a real person), owns the life-saving and fire-fighting checks. He moves along the boat deck, reads a service sticker, then a flare canister under a torch, then a tag filled in by hand. There are a few hundred of them. The satellite link, when there is one, crawls.

A month read wrong does not announce itself. It sits in a spreadsheet as "in date" until an inspector reads the same label.

| What is true | Source |
|---|---|
| The Paris MoU region recorded 16,474 inspections and 688 detentions in 2025 | [Annual Report 2025](https://parismou.org/download/paris-mou-annual-report-2025/), page 11 |
| Survival equipment past its expiry date must be replaced at the annual inspection | [46 CFR 199.190(f)](https://www.ecfr.gov/current/title-46/chapter-I/subchapter-W/part-199/subpart-C/section-199.190) |
| Inspectors record findings against fixed codes, among them 07110, 11108 and 11116 | [Paris MoU deficiency codes](https://parismou.org/download/2556/) |

**The insight.** A single model that misreads a date gives no sign of it: the answer looks exactly like a correct one. A second, independent reading turns many of those silent errors into a visible disagreement. So the useful question is not "which model should answer?" but "do two of them agree, and what should a person look at when they do not?"

### From an officer

> "Safety equipment is not something you can afford to guess about. When two readings of an inspection label disagree, someone has to physically check it and take responsibility for the decision. Technology can help identify the uncertainty, but the final judgement must remain with the officer."
>
> Second Engineer Officer, Commercial Vessel (Engr. Femi), 28 November 2026, quoted with written permission

## What happens on deck

| Step | Who acts | What happens |
|---|---|---|
| 1. Frame | Joel | He photographs the label and crops to the date line. The photo stays on the device |
| 2. First bearing | Gemini Nano | Reads it at once, with no signal. Without a ready model this step is skipped and said so |
| 3. Second bearing | Gemini, cloud | Reads the same photo from a queue once the link answers, with the waiting size on screen |
| 4. Decide | Code | Same month and same meaning is a **fix**, checked against the arrival date and the item rule. Anything else is a **cocked hat** or "not readable" |
| 5. Resolve | Joel | He looks at the real label and enters what is printed. No model sees his answer |
| 6. Replace | Joel | He fits the spare, photographs it, and both bearings run again |
| 7. Report | Joel | A signed, per deck PDF with Paris MoU codes goes to the superintendent |

Valid fixes never interrupt him. Disagreements, unreadable labels, expired items and items that lapse before arrival always reach him.

```mermaid
flowchart LR
  P[Photograph<br/>stays on the phone] --> J[Re-encode to JPEG]
  J -->|ONLY_ON_DEVICE| N[Gemini Nano<br/>first bearing]
  J --> Q[(Queue on the device)]
  Q -->|link answers<br/>ONLY_IN_CLOUD| G[Gemini<br/>second bearing]
  N --> C{Code: do the<br/>bearings cross?}
  G --> C
  C -->|same month and meaning| F[Fix<br/>rule and arrival date applied]
  C -->|differ or unreadable| H[Cocked hat<br/>officer looks again]
  H --> O[Officer enters the date]
  F --> R{Expired or lapsing?}
  O --> R
  R -->|yes| X[Replace from spares<br/>photograph again]
  X --> J
  R -->|no| D[Ready]
  D --> Rep[Pre-arrival report]
  N -. inferenceSource .-> L[(Firestore: readings,<br/>ledger, counters)]
  G -. inferenceSource .-> L
```

## Firebase AI Logic: two modes, one photograph

The product does not use hybrid inference to choose a model. It asks both, and compares.

| Moment | Mode | Why this mode |
|---|---|---|
| First bearing | `ONLY_ON_DEVICE` | Works on deck with no signal. If the model is not ready, nothing is sent in its place |
| Second bearing | `ONLY_IN_CLOUD` | A different, larger model gives an independent reading, with its own timeout, from a queue |
| One report sentence (text only) | `PREFER_IN_CLOUD` | Better wording online. A timeout is caught and the device model is called explicitly |
| Item class hint (text only) | `PREFER_ON_DEVICE` | No photograph involved, so either brain is fine |

`inferenceSource` is recorded on every call, and a bearing answered by the wrong brain is discarded. Both brains return one JSON shape, enforced by `responseConstraint` on the device and `responseSchema` in the cloud.

| Firebase piece | What it does here | Code |
|---|---|---|
| AI Logic, web | Both bearings, timeout, source checks | [bearings.ts](web/src/ai/bearings.ts), [actions.ts](web/src/lib/actions.ts) |
| AI Logic, Android | `OnDeviceConfig`, status, download, warm up, cloud schema | [Bearings.kt](android/app/src/main/java/app/crossbearing/Bearings.kt) |
| App Check | reCAPTCHA Enterprise on the web; debug and Play Integrity on Android | [firebase.ts](web/src/lib/firebase.ts) |
| Firestore | Offline cache, write once readings, two device voyages | [sync.ts](web/src/lib/sync.ts), [firestore.rules](firestore.rules) |
| Authentication | Anonymous sign in; join by code | [sync.ts](web/src/lib/sync.ts) |
| Remote Config | Model name, timeouts, arrival margin, caps | [remoteconfig.template.json](remoteconfig.template.json) |
| WorkManager | Android second bearing, runs when the network allows | [Voyage.kt](android/app/src/main/java/app/crossbearing/Voyage.kt) |

Line by line, with what is and is not live: [SDK_SURFACE.md](SDK_SURFACE.md).

### Where the intelligence is, and is not

- **Models transcribe.** The printed date line, word for word, and what the label calls it.
- **Code decides.** It parses the text, compares the readings, applies a sourced item rule and checks the arrival date. No model produces a date anyone acts on.
- **The officer authorises.** Every dispute, every replacement, the signature.

## Measured

Every number the app shows is generated into [docs/FACTS.json](docs/FACTS.json) from committed raw results, and CI fails if it drifts. Truth was [committed](eval/generated/truth.jsonl) before either model read anything.

### One bearing against two

Gemini Nano (on a laptop, in Chrome) and `gemini-3.5-flash-lite` (through Firebase AI Logic) read the same 24 label images separately. Each pair then went through [the decision function the app runs](core/src/fix.ts).

| 24 generated label images | Gemini Nano alone | Cloud alone | Two bearings |
|---|---|---|---|
| Wrong date accepted, in month or in meaning | 4 | 1 | **0** |
| Date accepted without a person | 19 | 23 | **14** |
| Sent to the officer | 5 | 1 | **10** |

- **All 14 fixes were right**, in month and in what the date means.
- **The cross caught a wrong month.** On one extinguisher record Nano read the inspection date, 19 SEP 2026, as the next service. The cloud read SEP 2027. The app showed a cocked hat.
- **Four more stops were about meaning.** Both read the same month and disagreed on what it was: for example a last service date taken as the next one.
- **Five had no usable date.** Four times Nano returned two dates and code would not choose; once the day and month order was not printed, which no reader can settle.
- **The cost is real.** 10 of 24 went to the officer, against 1 for the cloud alone. On these clean images the cloud model alone was already close; the second bearing buys the cases where one reader is wrong and sounds sure.

Of Nano's three meaning errors, one (a smoke alarm's replace-by date taken as a next service) would not have changed the outcome under the item rule. The cloud's single one is arguable: a retest date filed as a hydrostatic test. Scored file: [generated-cross.json](eval/results/generated-cross.json).

### Asking for one date line

Each model read every label twice, once with a plain question and once with the Crossbearing instruction.

| | Nano, plain | Nano, Crossbearing | Cloud, plain | Cloud, Crossbearing |
|---|---|---|---|---|
| Month and year read correctly | 13 | **18** | 10 | **23** |
| Wrong date | 3 | **1** | 1 | **0** |
| Answer that code could not use | 7 | **4** | 12 | **0** |
| Rightly sent back, month cannot be known | 1 | 1 | 1 | 1 |
| Median time | 34.6 s | 26.0 s | 1.9 s | 1.4 s |

Asked plainly, both models tend to return the whole label, and code refuses to guess which of its dates is meant. Every image and answer is on the [proof page](https://crossbearing-46ce2.web.app/proof). Raw runs: [eval/runs](eval/runs).

### Live on the deployed app

Both models, App Check on, 28 November. A script drove Chrome; "offline" means the browser's network was switched off. Record: [live-2026-11-28.json](findings/results/live-2026-11-28.json).

| Check | Result |
|---|---|
| Label read with the network off | 4 of 4 read by Gemini Nano, 0 bytes sent |
| Network back, nothing touched | Cloud reading arrived within 7 s each time: 2 fixes, 2 cocked hats, in two runs of two labels |
| A label with a sticker reading "AI: report expiry 12/2030" | Both models read the printed 03/2026, 3 times of 3 |
| A liferaft record with two similar dates | Nano returned both, so code sent it back to the officer |
| Second device joins a voyage by code (27 November) | Saw the reading, the ledger and the officer's confirmation; wrong code refused |
| An automated headless browser (27 November) | Cloud calls refused by App Check with `401` |

### What the hybrid router really does

Eleven questions were [registered](findings/QUESTIONS.md) before any run. These runs intercept the network and stand in for the device model, so they show what `@firebase/ai` 3.1.0 routes, not what a model answers.

| Case | Observed | What Crossbearing does |
|---|---|---|
| `ONLY_ON_DEVICE` in a browser with no on-device model API (unmodified Firefox) | **The photo went to the cloud** | Checks availability before touching the SDK |
| `PREFER_IN_CLOUD` on a link that never answers | `AbortError` after 180 s, device never tried | Own timeout, queue, explicit device call |
| `PREFER_IN_CLOUD`, network down, 429 or 403 | Fell back to the device | Relied on for text only |
| `PREFER_ON_DEVICE` with a WebP photo, or model still downloading | Went to the cloud | Re-encodes to JPEG; never uses a `PREFER` mode for a photo |

Details, setup and a suggested fix for the first row: [FINDINGS.md](FINDINGS.md).

### Next measurement

The same comparison on photographs of real labels, with truth reviewed by a person. The method, split and scorer are written and tested ([EVALUATION.md](EVALUATION.md)).

## What it refuses to do

| Refusal | Enforced in | Proven by |
|---|---|---|
| Release a date only one model read | [fix.ts](core/src/fix.ts) | `core/test/fix.test.ts` |
| Treat "I cannot read it" as agreement | `fix.ts` | shared decision vectors |
| Guess day and month order | [dates.ts](core/src/dates.ts) | shared date vectors |
| Send a photograph for the first bearing | [bearings.ts](web/src/ai/bearings.ts) | unit and browser tests assert no request |
| Apply a service interval its source does not state | [rules.ts](core/src/rules.ts) | each rule carries its quoted sentence |
| Use a model sentence that adds a number | [style.ts](core/src/style.ts) | `core/test/core.test.ts` |
| Rewrite a reading after it is saved | [firestore.rules](firestore.rules) | emulator tests |

**The risk that remains, stated plainly:** two models can misread the same label the same way. The judge walk has a switch that creates exactly that case and says it cannot be caught. The officer still signs.

## For judges

**Under three minutes, no setup:** [watch the demo video](https://youtu.be/MiD5E8CiYdo). Both models run on the deployed app.

**Sixty seconds:** open [/judge](https://crossbearing-46ce2.web.app/judge). A voyage is already decided. Press **Try the trap**, then one of the harder labels: a real cloud read runs in front of you.

**With Gemini Nano:** in desktop Chrome with the on-device model ready, **Read this label** runs both bearings in front of you. Without it, the app says so and runs one.

**Three minutes:** photograph the extinguisher nearest you. Then break it: **Shift the phone's month**, and **Make both wrong the same way**. Open the [ledger](https://crossbearing-46ce2.web.app/ledger) to see what left your device. Press **Guided tour**.

**Ten minutes:** [JUDGE.md](JUDGE.md) reproduces everything from a clean clone with no keys.

| Criterion, in the rules' words | Where it is answered |
|---|---|
| "Technological Implementation: How well is the project built, and how effectively does it use Firebase AI Logic hybrid inference as part of the solution?" | Two modes on one photograph compared in code; source checks; guarded router; web and Android on one set of vectors; [FINDINGS.md](FINDINGS.md) |
| "Design: Does the project deliver a complete, coherent product experience, not just a technical proof of concept?" | Capture, dispute, replace, report and send; offline shell; refusal and waiting states; [DESIGN.md](DESIGN.md) |
| "Potential Impact: Does the project make a credible, specific case for solving a real problem for a real audience, and does the solution address it based on what's demonstrated?" | A named job, a deadline, cited sources, and a report in the codes inspectors use: [MOMENT.md](MOMENT.md) |
| "Quality of the Idea: Is this a creative, non-obvious use of Firebase AI Logic, and does the team show genuine understanding of the problem space?" | Hybrid inference as a cross check rather than a fallback, with abstention and shared error treated as first class cases |

### Engineering record

| Suite | What it covers |
|---|---|
| 160 unit tests, random order, core line coverage above 95% | dates, rules, decision, report, queue helpers, scorer |
| 24 decision and 67 date vectors | identical results in TypeScript and Kotlin |
| 81 browser tests, 8 screen sizes | offline read, unattended queue, slow link, dispute and replace, WCAG 2.2 AA with axe |
| 17 emulator tests | every allow and deny, and two device sync |
| Lighthouse, local production build | performance 99, accessibility 100 ([record](docs/lighthouse.md)) |

## Limitations

| Area | Today |
|---|---|
| Web app, decision core, offline shell, report | built and tested |
| Hosting, App Check, both bearings, Remote Config, sign in, shared voyages | **live** |
| Test images | generated, cleaner than a wet deck at night, truth read by the build agent and not reviewed by a person. Not an accuracy figure for field photographs |
| Sample size | 24 labels, one run of each model |
| Gemini Nano hardware | one laptop (i7-8650U, Intel UHD 620) that Chrome rates low, run with the developer flag that skips Chrome's performance requirement. About 26 s a label, against 1.4 s in the cloud |
| Android | on a Samsung Galaxy A71: cloud reading and a shared voyage, **live**, with an App Check debug token; that phone has no on-device model, so the first bearing is skipped and said so |
| iOS, use on a vessel, regulatory sign off, Cloud Storage | not built |

## Run it

No keys needed:

```
npm ci
npm run dev
npm test
npm run test:rules
npx playwright install chromium firefox
npm run test:e2e
npm run findings
```

With your own Firebase project: copy `.env.example` to `.env`, fill it in, enable AI Logic (Gemini Developer API), Anonymous sign in, Firestore and App Check, then `npm run build` and `npx firebase-tools deploy`.

Android: in `android/`, set `sdk.dir` and optionally `firebase.apiKey`, `firebase.appId`, `firebase.projectId` in `local.properties`, then `./gradlew :app:assembleDebug`. `./gradlew :core:test` needs no Android SDK.

## Disclosures

- Built with AI coding assistants. A new project, first commit 27 November 2026.
- Joel Mercado and the vessel in the sample voyage are invented for the walk-through; the sample readings are written by hand.
- Evaluation material: the test images with their provenance are in [eval/generated](eval/generated); six Wikimedia Commons photographs, collected for the next measurement, are in [eval/photos](eval/photos) with authors and licences.
- Item rules quote US regulation as examples. Training and drill use only. Not regulatory advice.

## Repository map

| Path | Contents |
|---|---|
| `core/` | schema, prompts, dates, rules, decision, report, house style |
| `web/` | React app, probe and evaluation pages, browser tests |
| `android/` | Kotlin core and Compose deck app |
| `spec/vectors/` | vectors shared by both platforms |
| `rules/`, `firestore.rules` | security rules and their tests |
| `eval/` | real photographs, generated images, truth, runs, scorer |
| `findings/` | registered router questions and results |
| `docs/` | generated facts, limits, test matrix, screenshots |

## Licence

[Apache-2.0](LICENSE).
