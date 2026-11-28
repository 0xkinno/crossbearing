# Findings: how the hybrid router behaves

Questions registered in [findings/QUESTIONS.md](findings/QUESTIONS.md), commit
`f7e8346b450295a52e509821bd340ded42110cce`, before any run. (Before the first push the author email
on all commits was set to the account address, which changes hashes; dates and content are unchanged.)

Run: 27 November 2026. `firebase` 13.4.0 (`@firebase/ai` 3.1.0). Raw output:
[findings/results/stubbed.json](findings/results/stubbed.json). Reproduce with `npm run findings`
(about four minutes, because one question waits out the default timeout).

**These are stubbed runs.** The cloud endpoint is intercepted and the on-device model is a stub, so
they show what the SDK routing code does. No request reached Google. One change from the registered
setup: the installed Google Chrome 158 rejected a protocol call made by Playwright 1.65.1, so the
runs use Playwright Chromium 159.0.8154.6, plus an unmodified Firefox 159.0 for Q10. The same
questions have not been re-run with a real device model. The app's own flows have: see
[findings/results/live-2026-11-28.json](findings/results/live-2026-11-28.json).

## Results

| Q | Setup | What happened | Time |
|---|---|---|---|
| Q1 | prefer in cloud, network down | answered on device | 16 ms |
| Q2 | prefer in cloud, link held open | `AbortError`, no fallback, device never tried | 180,015 ms |
| Q3 | same, 8 s timeout | `AbortError`, no fallback | 8,011 ms |
| Q4 | prefer in cloud, 429 | answered on device | 16 ms |
| Q5 | prefer in cloud, 403 | answered on device | 14 ms |
| Q6 | prefer on device, WebP photo | answered in the cloud, photo sent | 13 ms |
| Q7 | prefer on device, model downloadable | answered in the cloud | 14 ms |
| Q8 | prefer on device, device throws mid call | error thrown, no cloud rescue | 2 ms |
| Q9 | two device calls | two sessions created, nothing carries over | n/a |
| Q10 | **only on device, no `LanguageModel` global** | **answered in the cloud, photo sent** | 18 ms |
| Q10 | **same, unmodified Firefox 159** | **answered in the cloud, photo sent** | 170 ms |
| Q11 | only on device, `unavailable` | error `AI/api-not-enabled`, nothing sent | 2 ms |

## Q10: `ONLY_ON_DEVICE` can send the request to the cloud

The web guide describes `ONLY_ON_DEVICE` as: use the on-device model if it is available, otherwise
throw. In `@firebase/ai` 3.1.0 that holds only when the browser has a `LanguageModel` global (Q11).
Where there is none, as in Firefox, the adapter is never built:

- `chromeAdapterFactory` returns `undefined` unless `LanguageModel` exists.
- `callCloudOrDevice` begins `if (!chromeAdapter)` and calls the cloud, before the mode is read.

The response reports `inferenceSource: "in_cloud"`, so an app that checks the source learns of it
only after the bytes have left. For an app that promises a photo stays on the phone, checking after
the call is too late.

**What Crossbearing does.** It checks for `LanguageModel` and for `availability() === "available"`
itself, and does not call the SDK for the first bearing unless both hold
([web/src/ai/bearings.ts](web/src/ai/bearings.ts)). A test asserts that no request leaves in a
browser without the model.

**Suggested fix.** In `getGenerativeModel`, when the mode is `ONLY_ON_DEVICE` and no adapter can be
built, throw instead of building a cloud-only model.

## Q2 and Q3: a slow link is not treated as a failed one

Fallback in `PREFER_IN_CLOUD` happens for `AIError` codes `fetch-error`, `error` and
`api-not-enabled`. A request that reaches its timeout throws a `DOMException` named `AbortError`,
which is not an `AIError`, so nothing falls back. With the default timeout the caller waits three
minutes and then gets no answer, with a working on-device model sitting idle. A ship's satellite
link is more often slow than dead.

**What Crossbearing does.** The cloud bearing runs from a queue with its own timeout from Remote
Config and a link check first. Report wording catches `AbortError` and calls the device model
explicitly, labelled as such.

## Q6, Q7, Q8: matching the code, worth knowing

`PREFER_ON_DEVICE` sends a WebP photo to the cloud (only JPEG and PNG run on device), does the same
while the model is still downloadable, and does not rescue a device call that fails after it starts.
Crossbearing re-encodes every photo to JPEG and never uses a `PREFER` mode for a photo.
