# Test matrix

All dates 2026. "Stub" means a stand-in device model and intercepted cloud requests: it tests the app, not a model.

| Platform | Device bearing | Cloud bearing | Network | Date | Result |
|---|---|---|---|---|---|
| Web, Chromium | stub | intercepted | offline then online | 27 Nov | pass: reads offline, fixes unattended |
| Web, Chromium | none | intercepted | online | 27 Nov | pass: nothing sent for the first bearing |
| Web, Chromium | stub | held open | slow | 27 Nov | pass: times out at 12 s, stays queued |
| Web, Chromium | stub | disagreeing | online | 27 Nov | pass: cocked hat, officer, replacement, rectified |
| Web, eight viewports | n/a | n/a | online | 27 Nov | pass: layout, fonts, console, axe WCAG 2.2 AA |
| Web, service worker | n/a | n/a | offline reload | 27 Nov | pass |
| SDK router, Chromium and Firefox | stub | intercepted | various | 27 Nov | 11 questions recorded |
| Deployed `/eval.html`, Chrome with Gemini Nano | real, 24 generated images, two instructions | not run | online | 28 Nov | 48 readings, none failed |
| Deployed judge walk, Chrome with Gemini Nano | real | real, drawn and generated labels | online | 28 Nov | pass: trap read correctly by both 3 of 3; two-date label sent back |
| Deployed own voyage, Chrome with Gemini Nano | real | real, generated labels | off then on (by script) | 28 Nov | pass, two runs: read offline, 2 fixes and 2 cocked hats unattended, one cloud call per label |
| Samsung Galaxy A71, Android 12, debug APK | unavailable, skipped and said so | real, drawn label | online | 28 Nov | pass: sign in, cloud reading, start voyage, add item, open item. Camera capture and the background queue not yet exercised |
| Android build and Kotlin core | n/a | n/a | n/a | 27 Nov | debug APK builds; shared vectors pass |
| Firestore rules, emulator | n/a | n/a | n/a | 28 Nov | 17 tests pass |
| Voyage sync, two devices, Auth and Firestore emulators | hand made | hand made | online | 27 Nov | pass, after fixing a counter race |
| Deployed web, embedded Chromium | unavailable, nothing sent | real, drawn labels | online | 27 Nov | pass: cloud reads correct, App Check ok; sign in not enabled |
| Deployed web, two browsers, one voyage | unavailable, nothing sent | real | online | 27 Nov | pass: join, wrong code refused, sync, officer confirmation |
| Deployed `/eval.html`, embedded Chromium | not run | real, 24 generated images, two instructions | online | 28 Nov | 48 calls, none failed |
| Galaxy A71 camera to a second device on the web | skipped, no model | real, photograph by the owner | offline steps, then online | 28 Nov | pass: cloud reading SEP 2027 arrived on the laptop in the shared voyage |
| iOS | | | | | not built |
