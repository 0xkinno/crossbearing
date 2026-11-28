# Devpost submission

Written against the standard Devpost fields and the rules. **Match it to the live form before pasting** (`HUMAN_ONLY.md` item 10). Update the lines marked PENDING first.

## Project name
Crossbearing

## Elevator pitch
Crossbearing helps a ship's officer clear safety equipment expiry checks before port. Gemini Nano reads each label offline; Gemini in the cloud reads it again on reconnect; code trusts a date only where both readings cross.

## Inspiration
A navigator never trusts one bearing. A third officer with 40 hours before arrival, a few hundred labels and no signal should not have to trust one model either.

## What it does
The officer photographs each safety label. Gemini Nano reads it on the phone at once, with no signal. When the link allows, Gemini in the cloud reads the same photo again. Code parses both verbatim strings and fixes a date only where month and meaning agree, then checks it against the arrival date and a sourced item rule. Disagreements and unreadable labels go back to the officer, who looks again, replaces what has expired, re-photographs the spare and exports a pre-arrival report with Paris MoU deficiency codes.

## What has run
Live on the web and on an Android phone: the cloud bearing with App Check, sign in, shared voyages. The on-device bearing is built and tested against a stand-in; no Gemini Nano reading has been recorded, because the hardware available does not meet the published requirements. Update this paragraph if a device run is made.

## How we built it (Firebase AI Logic)
- `ONLY_ON_DEVICE` for the first bearing with a JSON constraint (`web/src/ai/bearings.ts`; Android `Bearings.kt` with `OnDeviceConfig`).
- `ONLY_IN_CLOUD` for the second bearing with a response schema and a per request timeout, run from a queue (web) and WorkManager (Android).
- `PREFER_IN_CLOUD` for one report sentence, with the timeout case handled explicitly; `PREFER_ON_DEVICE` for an optional text hint.
- `inferenceSource` recorded on every call; a bearing answered by the wrong brain is discarded.
- App Check, Anonymous Authentication, Firestore with offline persistence and write-once readings, Remote Config, Hosting.
- One decision core in TypeScript and Kotlin, held together by shared test vectors.

## Challenges
We registered questions about the hybrid router before running them. In `@firebase/ai` 3.1.0, `ONLY_ON_DEVICE` in a browser with no on-device model API sent the request to the cloud, and a link that never answered ended in `AbortError` with no fallback. The app guards the first and works around the second.

## Accomplishments
An offline-to-fix loop that completes with nobody touching it (tested with a stub model); a decision that never releases a single-model date; accessibility checks passing on eight screen sizes.
Measured so far: on 24 generated label images, with truth registered first, the cloud model gave a usable correct month on 23 with our instruction against 10 with a plain question, and 0 wrong. Generated images, one brain: not an accuracy claim about real labels.
PENDING: the two bearing result on photographs of real labels. Do not claim one until `EVALUATION.md` shows it.

## What we learned
Fallback modes are about failures, not slowness. Checking which brain answered after the call is too late for privacy.

## What's next
A held-out set from real ships, a verified officer identity, iOS.

## Built with
firebase, firebase-ai-logic, gemini-nano, gemini, app-check, firestore, remote-config, firebase-authentication, firebase-hosting, react, typescript, kotlin, jetpack-compose, camerax, workmanager

## Platforms
Primary: **Web (Chrome)**. Also: Android.

## Links
- Repository: https://github.com/0xkinno/crossbearing
- Live app: https://crossbearing-46ce2.web.app
- Video: PENDING

## New or existing
New project, first commit 27 November 2026. Built with AI coding assistants. No pre-existing code beyond public libraries.

## Testing instructions
Open the live link, then `/judge`: no login. In desktop Chrome with Gemini Nano enabled both bearings run; elsewhere one bearing runs and the page says why. Without keys: `npm ci && npm run dev`. App Check debug tokens: set `VITE_APPCHECK_DEBUG=1` locally and register the printed token.
