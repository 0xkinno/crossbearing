# Evaluation

**Status: NOT RUN.** No model has read any evaluation photo. There is no headline number yet.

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
