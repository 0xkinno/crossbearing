# Security and privacy

## What leaves the device
| Data | Where | When |
|---|---|---|
| One re-encoded JPEG of a label (no metadata) | Gemini through Firebase AI Logic | the cloud bearing only |
| Text of one report finding | Gemini, or the device model | report wording, on request |
| A short item description | device model or Gemini | optional class suggestion |
| Readings, decisions, ledger entries, counters, officer name | the voyage's Firestore documents | joined voyages only |

Photos are never written to Firestore or Cloud Storage. They stay in the browser's IndexedDB or the app's private files.

The device bearing sends nothing. This is enforced before the SDK is called (`takeDeviceBearing`), because of [FINDINGS.md](FINDINGS.md) Q10.

## Controls
- App Check with reCAPTCHA Enterprise on the web; Play Integrity in release and debug tokens in debug builds on Android.
- Firestore rules: members only, readings and ledger write once, closed key lists, server timestamps, default deny. 16 rule tests and one two device sync test on the emulators (`npm run test:rules`).
- Anonymous Authentication; joining needs a 10 character secret whose SHA-256 is stored.
- No secret is committed. Firebase web keys identify a project and are not secrets, but they live in untracked env files anyway.

## Known limits
- The global counters accept a step of one from any signed in client, so a determined person can inflate them. They are a usage tally, not evidence.
- Cloud read caps in the judge walk are kept in the browser and can be cleared. App Check and the project quota are the real limit.
- Anyone holding a join code can join that voyage.
- Officer entries record a typed name, not a verified identity.
- A text instruction stuck on a label could mislead a model. The prompt tells models to ignore it, the other model and the officer are the check, and results are recorded in `EVIDENCE.md` once real runs exist.
