# Evaluation

**Status.** The two bearing comparison has run on 24 generated label images. It has **not** run on photographs of real labels; that is the next measurement.

## Generated set, 28 November 2026

24 images made by an image generator, each carrying a signed C2PA manifest from Google declaring it AI generated (`eval/generated/PROVENANCE.csv`). Truth committed before any model run in `eval/generated/truth.jsonl`, read by the build agent and not reviewed by a person.

| Run | File | Where |
|---|---|---|
| Cloud, `gemini-3.5-flash-lite` | `eval/runs/generated-cloud-2026-11-28.json` | deployed `/eval.html?bearings=cloud` |
| Device, Gemini Nano | `eval/runs/generated-device-2026-11-28.json` (conditions in the `.meta.json` beside it) | deployed `/eval.html?bearings=device`, laptop Chrome |

```
node eval/score.ts generated eval/runs/generated-cloud-2026-11-28.json
node eval/score.ts cross-generated eval/runs/generated-device-2026-11-28.json eval/runs/generated-cloud-2026-11-28.json
```

### Two bearings

Decided per label by `decide()` in `core/src/fix.ts`, the function the app runs.

| | Nano alone | Cloud alone | Two bearings |
|---|---|---|---|
| Usable date, accepted without a person | 19 | 23 | 14 |
| of those, wrong month | 1 | 0 | 0 |
| of those, wrong meaning | 3 | 1 | 0 |
| Sent to the officer | 5 | 1 | 10 |

The 10: one month dispute (`Extinguisher_8`), four meaning disputes (`Gas_Cylinder_2`, `Gas_Cylinder_3`, `Safety_firstaid_box`, `Smoke_alarm_1`), five with no usable date (`Extinguisher_7`, which no reader can settle, and four where Nano returned two dates).

The scorer written before the run (`crossScore`) compares months only. It calls the four meaning disputes "false disputes" because the months agree, and reports them that way in the scored file. Against the registered truth, one of the two readings had the meaning wrong in each of the four. The meaning counts above were added to the scorer after the runs, and are labelled here for that reason.

Read with care: `Smoke_alarm_1` (replace-by read as next service) would have reached the same outcome under the item rule. `Gas_Cylinder_2` (a retest date filed as hydrostatic test) is arguable.

### One reader, two instructions

| | Nano plain | Nano Crossbearing | Cloud plain | Cloud Crossbearing |
|---|---|---|---|---|
| Correct month and year | 13 | 18 | 10 | 23 |
| Wrong | 3 | 1 | 1 | 0 |
| Unusable by code | 7 | 4 | 12 | 0 |
| Rightly sent back | 1 | 1 | 1 | 1 |
| Median ms | 34638 | 26049 | 1894 | 1441 |

### Limits
Generated images are clean and regular. The prompt was written before these images existed but was not tuned against a held-out split of them. One run per model. Device timings are from one low rated laptop that slept during the run; two timings include that sleep. This result is never merged with the photograph set.

## Question
How many wrong dates reach the officer unflagged with one bearing (device alone) against two (device and cloud and code)? Both directions are reported: silent errors (both agree, both wrong) and false disputes (the device was right and the officer was still interrupted).

## Dataset
- 6 photos from Wikimedia Commons under CC0 or CC BY-SA, each listed with author, licence and hash in `eval/photos/LICENSES.csv`.
- 150 search results were listed, 105 downloaded before the host rate limited further requests, and each of those was looked at. Only photos with a printed or handwritten date legible at full size were kept.
- **6 is far below the floor of 30.** A held-out set drawn from it would be 4 photos. No claim should rest on that; `HUMAN_ONLY.md` lists it as an optional step.
- All six are fire extinguisher labels. No liferaft, release unit, EPIRB, flare or light label with a legible date was kept.
- They are hard cases on purpose where they happen to be: a punched tag, a Thai calendar year, a Minguo calendar date that the parser does not read, handwritten dates, and an approval date that is not an expiry.

## Truth
Drafted by the build agent reading each image at full resolution (a third reader, not one of the two bearings): `eval/truth-draft.jsonl`. A person reviews each row in `eval/review.html`. Only reviewed rows enter `eval/truth.jsonl`, which is committed before any model run. Its commit hash will be recorded here: **pending**.

## Method
- Split by photo hash: first third `dev`, the rest `heldout`, run once.
- Four configurations per photo (`web/eval.html`): device plain prompt, device Crossbearing prompt, cloud plain, cloud Crossbearing.
- `node eval/score.ts heldout eval/runs/<run>.json` writes `eval/results/heldout.json`; `npm run facts` copies it into `docs/FACTS.json`. The scorer has its own tests (`eval/test/score.test.ts`).
- Month and year decide correctness. Reading any date from a photo labelled unreadable counts as wrong.

## Misses
None on the photograph set; nothing has run on it. Misses on the generated set are listed above and in `eval/results/`.
