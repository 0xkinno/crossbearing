# Evaluation

**Headline status: NOT RUN.** No model has read any evaluation photograph, so there is no two bearing number yet. A separate one brain measurement on generated images has run.

## Generated set: the cloud instruction, run 28 November 2026

24 images made by an image generator, each carrying a signed C2PA manifest from Google declaring it AI generated (`eval/generated/PROVENANCE.csv`). Truth committed before the run in `eval/generated/truth.jsonl`, read by the build agent and not reviewed by a person. Run: `eval/runs/generated-cloud-2026-11-28.json`, cloud bearing only, on the deployed `/eval.html?bearings=cloud`. Score: `node eval/score.ts generated <run>`.

| | Plain question | Crossbearing instruction |
|---|---|---|
| Correct month and year | 10 | 23 |
| Wrong | 1 | 0 |
| Unusable by code | 12 | 0 |
| Rightly sent back | 1 | 1 |
| Median ms | 1894 | 1441 |
| Output tokens, all 24 | 2540 | 1076 |

Misses of the plain question, by id, are in `eval/results/generated.json`: twelve were whole label transcriptions with several dates, which the parser refuses, and one gave the earlier certified date. Under the Crossbearing instruction the label meaning differed from truth on 2 of 24 (a retest date read as a hydrostatic test; the unprinted order label given no role).

Limits: generated images are clean and regular; the prompt was written before these images existed but was not tuned against a held-out split of them; one brain only; one run. This result is never merged with the photograph set.

## Question
How many wrong dates reach the officer unflagged with one bearing (device alone) against two (device and cloud and code)? Both directions are reported: silent errors (both agree, both wrong) and false disputes (the device was right and the officer was still interrupted).

## Dataset
- 6 photos from Wikimedia Commons under CC0 or CC BY-SA, each listed with author, licence and hash in `eval/photos/LICENSES.csv`.
- 150 search results were listed, 105 downloaded before the host rate limited further requests, and each of those was looked at. Only photos with a printed or handwritten date legible at full size were kept.
- **6 is far below the floor of 30.** A held-out set drawn from it would be 4 photos. No claim should rest on that; `HUMAN_ONLY.md` item 6 asks for real labels to be added.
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
None recorded; nothing has run.
