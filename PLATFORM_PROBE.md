# Platform probe

**Status: partly run.** Items that need the Firebase project, Gemini Nano or the phone are not run.

| Check | Result | Date |
|---|---|---|
| Build machine | Windows 10 Pro, Node 24.14.1, JDK 17.0.13 | 27 Nov 2026 |
| Google Chrome installed | 158 line; rejected `Browser.setDownloadBehavior` from Playwright 1.65.1 | 27 Nov 2026 |
| `firebase` / `@firebase/ai` | 13.4.0 / 3.1.0, router re-read in this source | 27 Nov 2026 |
| Router behaviour, stubbed | 11 questions, `findings/results/stubbed.json` | 27 Nov 2026 |
| Android SDK build | `firebase-ai` 18.2.0, `firebase-ai-ondevice` 16.0.0-beta08, compileSdk 36: debug APK builds | 27 Nov 2026 |
| Laptop Gemini Nano with image input | NOT RUN (the owner reports it works; not verified here) | |
| Phone model, Android version, `FirebaseAIOnDevice.checkStatus()` | NOT RUN, no phone connected | |
| Free tier cloud model answers | NOT RUN. Default `gemini-3.5-flash-lite`, listed in the docs | |
| App Check token on hosted origin | NOT RUN | |
| Anonymous Auth, Remote Config, Firestore offline sync on a real project | NOT RUN. Rules pass on the emulator | |
| Server prompt template on Spark | NOT RUN. Docs list templates as unsupported for hybrid | |
| Text to speech | not used, not probed | |

The web probe is `/probe.html`; the Android probe is the **Probe** button. See `HUMAN_ONLY.md` items 4 and 5.
