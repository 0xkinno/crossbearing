# Red team log

The five role red team is defined on the **deployed** URL. The app is deployed; no full round has been run yet and none is claimed clean.

## Round 1 on the deployed site and repository, 28 November 2026 (self, not the five role round)

| # | Severity | Finding | State |
|---|---|---|---|
| A | high | The headline idea, two bearings, had no run with a real device model | fixed 28 November: measured on 24 generated images and run live |
| B | medium | A judge installing the debug APK cannot take a cloud reading without a registered token | disclosed; web is the primary platform |
| C | medium | The repository is private | fixed 29 November: public, Apache-2.0 shown |
| D | low | All 14 routes answer; relative links in the main documents resolve | passed |
| E | high | Two queue triggers arriving together sent one photograph to the cloud twice | fixed; found by a browser test retry, one call per label in the live run after |
| F | medium | On a low rated laptop a device reading takes 16 to 35 s | disclosed; the reading runs without signal and the app shows its state |

## Self review, 27 November 2026 (by the build agent)

| # | Severity | Finding | State |
|---|---|---|---|
| 1 | high | Anonymous sign in was off on the real project | fixed in the console; two device voyage verified |
| 11 | medium | The 24 images supplied for evaluation were generated, so cannot stand as photographs | handled: separate labelled set |
| 2 | high | No headline number; the evaluation set is 6 photos | headline now measured on generated images; the photograph set is still open |
| 3 | high | The judge walk shows hand written readings, labelled, instead of a recorded run | open, disclosed on screen |
| 4 | high | No video | fixed 29 November: published |
| 5 | medium | Two counters created together failed the rules | fixed, found by `rules/sync.test.ts` |
| 6 | medium | The month fault switch left year-first dates unchanged | fixed, found by a unit test |
| 7 | medium | A replaced item with an identical photo inherited old readings | fixed, found by a browser test |
| 8 | medium | Footer layout shift on screens that load late | fixed, found by Lighthouse |
| 9 | low | Heading order on the landing page | fixed, found by Lighthouse |
| 10 | low | Landing text said bytes are shown before every send; the queue shows the waiting size | wording fixed |
