# Router questions, registered before any run

SDK under test: `firebase` 13.4.0, which bundles `@firebase/ai` 3.1.0. Browser: Google Chrome stable
on Windows, driven by Playwright. Each question records the brain that answered
(`response.inferenceSource`), the error type if any, whether the SDK fell back, and the elapsed time.

| Q | Question | Setup | What the public docs lead us to expect |
|---|---|---|---|
| Q1 | `PREFER_IN_CLOUD`, network down: does it fall back to the device, and how fast? | cloud request aborted at the network layer | falls back |
| Q2 | `PREFER_IN_CLOUD`, link slow but alive: does it fall back, or wait? | cloud request held open, default timeout | not stated |
| Q3 | Q2 with `singleRequestOptions.timeout = 8000`: what error type, any fallback? | same, with timeout | not stated |
| Q4 | `PREFER_IN_CLOUD`, cloud returns 429: falls back? | response fulfilled with 429 | falls back |
| Q5 | `PREFER_IN_CLOUD`, App Check rejected (403): falls back? | response fulfilled with 403 | not stated |
| Q6 | `PREFER_ON_DEVICE` with an `image/webp` photo: which brain answers? | webp inline data | cloud |
| Q7 | `PREFER_ON_DEVICE` while the model is `downloadable`: which brain answers? | availability stubbed to `downloadable` | cloud |
| Q8 | `PREFER_ON_DEVICE`, device throws after the call starts: rescued by the cloud? | session prompt throws | not stated |
| Q9 | Two device calls in a row: is the session reused? | count `create()` calls | not stated |
| Q10 | `ONLY_ON_DEVICE` in a browser with no `LanguageModel` global: error, or a cloud request? | global removed before the page loads | docs: "otherwise, throw an exception" |
| Q11 | `ONLY_ON_DEVICE` when `availability()` is `unavailable`: error, or a cloud request? | availability stubbed | throws |

## How the conditions are made

Two kinds of run, always labelled:

- **Stubbed**: the cloud endpoint is intercepted by Playwright and the on-device `LanguageModel` is a
  stub with a stated availability. This isolates the routing code inside the SDK. No request reaches
  Google and no real key is used. It shows what the SDK does, not what a model answers.
- **Real**: the same questions on a real Firebase project and a Chrome profile with Gemini Nano
  downloaded. These need the project in `HUMAN_ONLY.md` and are recorded separately.
