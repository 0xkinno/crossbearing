# Sponsor intel

Read 27 November 2026 from the official pages and from the published SDK source.

| Fact | Source |
|---|---|
| Hybrid inference has four modes: `ONLY_ON_DEVICE`, `ONLY_IN_CLOUD`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD` | https://firebase.google.com/docs/ai-logic/hybrid/web/get-started |
| `ONLY_ON_DEVICE` is documented as: use the on-device model if available, otherwise throw | same page; contradicted in one case, see `FINDINGS.md` Q10 |
| Server prompt templates are not supported for hybrid implementations; count tokens should not be relied on | same page, "Features not yet supported" |
| On device accepts JPEG and PNG images only; web on-device needs Chrome 139 or later on desktop | same page |
| App Check enforcement for AI Logic applied automatically to all projects on 2 November 2026 | https://firebase.google.com/docs/ai-logic/app-check |
| Gemini 2.5 general-use models are deprecated; `gemini-3.5-flash-lite` and `gemini-3.8-flash` are listed replacements | same page banner |
| Android: `firebase-ai:18.2.0` with `firebase-ai-ondevice:16.0.0-beta08`, minimum API 26, not yet in the BoM | https://firebase.google.com/docs/ai-logic/hybrid/android/get-started |
| `firebase` 13.4.0 bundles `@firebase/ai` 3.1.0; an inline data part is typed `{ type: "inlineData" }` | npm, `ai-public.d.ts` |

## Depth ladder for this build

1. Two hybrid modes on the same input, with `inferenceSource` recorded on every call. Built.
2. `PREFER_IN_CLOUD` and `PREFER_ON_DEVICE` used only where their behaviour is safe, text only. Built.
3. Structured output on both brains (`responseConstraint`, `responseSchema`). Built.
4. Per request timeout, App Check, Remote Config for model names, Firestore offline persistence, Anonymous Auth. Built; live only once a project is wired.
5. Server prompt templates: documented as unsupported for hybrid. The probe page records what a template call returns; not claimed.
6. Text to speech: not used.
