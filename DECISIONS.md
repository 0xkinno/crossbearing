# Decisions

One line each, with the reason.

1. Pinned `firebase` 13.4.0 (`@firebase/ai` 3.1.0): newest on 27 November; the router was re-read in that source rather than in 2.16.0.
2. TypeScript 5.9 and Vite 7: the newest majors of both are very recent and add nothing the app needs.
3. The device bearing checks `availability()` before calling the SDK: see FINDINGS.md Q10.
4. A day that differs between two readings is a cocked hat, as well as month, year or role: it is the stricter rule.
5. An agreed date whose meaning is not printed (`unknown`, or a manufacture date) is "not readable, look again": code will not guess an interval.
6. Readings pair on photo hash and item generation, so a replaced item never inherits the old item's readings.
7. Officer entries are stored as readings with source `officer`, so a second device computes the same fix.
8. The ledger is written locally before a call and shared once settled, because shared entries are write once.
9. Regulation quoted from 46 CFR (public, quotable) rather than SOLAS text, which was not available to read.
10. The sample voyage is written by hand and says so; no run is presented as recorded until one exists.
11. Judge caps are per browser: a static site cannot enforce a global daily cap; App Check and project quota protect the endpoint.
12. Android asks for JSON in the prompt on device and parses it with the shared abstain rules, instead of the KSP schema processor: one parser for both platforms.
13. Android builds without `google-services.json`: project values come from `local.properties`, so a clean clone compiles.
14. Router findings were run on Playwright Chromium and Firefox: the installed Chrome 158 rejected a protocol call from Playwright 1.65.1.
15. Emulator tests use `firebase-tools` 13: newer versions require Java 21 and this machine has 17.
16. Author email set to the account noreply address on every unpushed commit before the first push; no commit was squashed or reordered.
17. Gemini Nano was run on this laptop with `BypassPerfRequirement`, disclosed wherever its numbers appear: no supported device model hardware was available.
18. The model and Chrome's temporary files live in `.chrome-profile` inside the project, so one folder removes them.
19. Meaning errors are scored beside month errors: a last service date taken as a next service is wrong even when the month matches.
