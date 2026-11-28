# SDK surface

Web: `firebase` 13.4.0 (`@firebase/ai` 3.1.0). Android: BoM 35.2.0, `firebase-ai` 18.2.0, `firebase-ai-ondevice` 16.0.0-beta08.

"Live" means it has run on the deployed app against the real project (27 and 28 November 2026). Device rows ran on one laptop with Gemini Nano.

| Feature | Where | Tested how | Live |
|---|---|---|---|
| `getAI` with `GoogleAIBackend` | `web/src/lib/firebase.ts:73` | build, browser tests | yes |
| `ONLY_ON_DEVICE`, device bearing | `web/src/ai/bearings.ts:48` | stub, then Gemini Nano on 24 images and the live app | yes |
| Availability guard before the SDK | `web/src/ai/bearings.ts:104` | unit and browser tests | n/a |
| `responseConstraint` on device | `web/src/ai/bearings.ts:55` | Gemini Nano returned the JSON shape on every constrained call | yes |
| `initializeDeviceModel` | `web/src/ai/bearings.ts:139` | started the model download and reported progress | yes |
| `ONLY_IN_CLOUD`, cloud bearing, `responseSchema` | `web/src/ai/bearings.ts:63` | intercepted requests | yes |
| Per request `timeout` | `web/src/ai/bearings.ts` `takeCloudBearing` | browser test, slow link | yes |
| `PREFER_IN_CLOUD` wording with `AbortError` handling | `web/src/lib/actions.ts:247` | type checked; SDK behaviour in findings Q2, Q3 | no |
| `PREFER_ON_DEVICE` class hint | `web/src/lib/actions.ts:267` | type checked | no |
| `inferenceSource` recorded | `web/src/ai/bearings.ts` `ask`, ledger | browser test | yes |
| App Check, reCAPTCHA Enterprise | `web/src/lib/firebase.ts:50` | type checked | yes |
| Anonymous Auth | `web/src/lib/firebase.ts:81` | type checked | yes |
| Firestore persistent cache, listeners, batches, `increment` | `web/src/lib/firebase.ts:59`, `web/src/lib/sync.ts` | rules and a two device sync test on the emulators | yes |
| Remote Config | `web/src/lib/firebase.ts:66`, `remoteconfig.template.json` | template deployed | yes |
| Hosting | `firebase.json` | all routes answer | yes |
| Android `OnDeviceConfig(ONLY_ON_DEVICE)` | `android/app/src/main/java/app/crossbearing/Bearings.kt:72` | compiles | no |
| Android `FirebaseAIOnDevice.checkStatus` | `Bearings.kt` | run on SM-A715F: `UNAVAILABLE` | yes |
| Android `download`, `warmUp` | `Bearings.kt` | compiles | no |
| Android `ONLY_IN_CLOUD`, `Schema`, `RequestOptions` timeout | `Bearings.kt:111`, `:122`, `:123` | run on SM-A715F | yes |
| Android `inferenceSource` checks | `Bearings.kt:100`, `:133` | run on SM-A715F | yes |
| Android App Check (debug, Play Integrity) | `Backend.kt:45`, `app/src/*/java/app/crossbearing/Attestation.kt` | run on SM-A715F | yes |
| WorkManager second bearing | `Voyage.kt:240` | compiles | no |

## Not used, so not claimed
Server prompt templates (one probe call only, `web/src/probe.ts`), Gemini Live, image generation, text to speech, function calling, Cloud Storage, Cloud Functions, Analytics, the KSP schema processor, iOS.
