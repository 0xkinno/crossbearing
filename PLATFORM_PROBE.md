# Platform probe

**Status: run on a laptop and one phone.** Records: [live-2026-11-27.json](findings/results/live-2026-11-27.json), [live-2026-11-28.json](findings/results/live-2026-11-28.json), `eval/runs/generated-device-2026-11-28.meta.json`.

| Check | Result | Date |
|---|---|---|
| Build machine | Windows 10 Pro, Node 24.14.1, JDK 17.0.13 | 27 Nov 2026 |
| Google Chrome installed | 158 line; rejected `Browser.setDownloadBehavior` from Playwright 1.65.1 | 27 Nov 2026 |
| `firebase` / `@firebase/ai` | 13.4.0 / 3.1.0, router re-read in this source | 27 Nov 2026 |
| Router behaviour, stubbed | 11 questions, `findings/results/stubbed.json` | 27 Nov 2026 |
| Android SDK build | `firebase-ai` 18.2.0, `firebase-ai-ondevice` 16.0.0-beta08, compileSdk 36: debug APK builds | 27 Nov 2026 |
| Laptop against Chrome's published requirements | i7-8650U, 4 cores, 15.4 GB RAM reported, Intel UHD 620 (1 GB), 71.9 GB free. Chrome asks for more than 4 GB of GPU memory, or 16 GB RAM with 4 cores. No model files in the Chrome profile folder. Source: https://developer.chrome.com/docs/ai/prompt-api | 28 Nov 2026 |
| Laptop Gemini Nano with image input | available with the flag `BypassPerfRequirement`; Chrome 158 rates the machine low. Model `nano_v3_gpu_component` 2025.8.8.1141, about 4 GB; install needs 20 GB free. Image reading median 26 s with the app instruction | 28 Nov 2026 |
| Galaxy S24 Ultra | not in Google's published device list for the Prompt API (Samsung entries start at the S25 line): https://developers.google.com/ml-kit/genai . Not tested | 28 Nov 2026 |
| Phone model, Android version, `FirebaseAIOnDevice.checkStatus()` | Samsung SM-A715F (Galaxy A71), Android 12 (API 31), 5.4 GB RAM, no AICore package: `UNAVAILABLE`. Anonymous sign in ok. Cloud reading of a drawn label: 08/2028 read correctly in the cloud in 4.6 s, `inferenceSource` in_cloud | 28 Nov 2026 |
| Free tier cloud model answers | `gemini-3.5-flash-lite` 2.2 to 3.0 s, `gemini-4-hydrogen` 3.0 to 5.4 s; `gemini-3.8-flash` 15.5 s once and over 30 s (`AbortError`) once | 27 Nov 2026 |
| App Check token on hosted origin | issued | 27 Nov 2026 |
| Anonymous Auth | signed in | 27 Nov 2026 |
| Remote Config on the real project | template deployed (version 1); defaults read | 27 Nov 2026 |
| Firestore on the real project | write accepted when signed in; two device voyage synced. Offline reading then reconnect run on the live app | 28 Nov 2026 |
| Server prompt template | 404, none created; not used | 27 Nov 2026 |
| Text to speech | not used, not probed | |

The web probe is `/probe.html`; the Android probe is the **Probe** button. To open the Chrome that has the model: `node scripts/nano_run.mjs --open`.
