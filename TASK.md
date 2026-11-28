# TASK

Ticked only when done and verified. Items that wait on a person point to HUMAN_ONLY.md.

### Phase 0. Repo and guards
- [x] Create repo, Apache-2.0 LICENSE, `.gitignore` (Section 1.5)
- [x] `.claude/settings.json`, commit-msg hook, `core.hooksPath`, no-claude workflow (1.2 to 1.4)
- [ ] Verify: a test commit with a co-author trailer is stripped locally and rejected in CI
  Open: stripped locally and rejected by the check script; the attribution gate passes on GitHub; a rejected push was not exercised there.
- [x] Clone references into `reference/` (Section 15)

### Phase 1. Rules, sponsor, moment (G0 to G2)
- [x] `RULES_EXTRACT.md`: criteria verbatim, required items, video rules, deadline in WAT, live form fields
- [x] `SPONSOR_INTEL.md`: hybrid docs, newest releases (Nano 4, TTS, templates, App Check enforcement), depth ladder
- [x] `MOMENT.md`: Joel, the 40 hours, cited sources (Paris MoU figures, deficiency codes, detention cost, connectivity)
- [x] Add an optional practitioner-quote item to `HUMAN_ONLY.md` (STCW instructor or serving officer); never wait on it
- [x] Write `HUMAN_ONLY.md` (Section 0.1) and `DECISIONS.md`
- [x] `THESIS.md` (Section 3)

### Phase 2. Probe and findings (G5)
- [x] Firebase project wired; App Check debug token registered; Anonymous Auth; Firestore; Remote Config
- [ ] `probe.html` and Android probe screen built; results captured automatically
  Open: the Android probe ran on a phone; the web probe has no saved record; results are not captured automatically from the web.
- [x] `PLATFORM_PROBE.md` complete on laptop and phone (5.1); blocking rule checked
  Laptop with Gemini Nano (flag disclosed) and Galaxy A71, 28 November.
- [x] `findings/QUESTIONS.md` committed; hash noted
- [ ] `findings/probe.spec.ts` run; `FINDINGS.md` written
  Open: stubbed router runs done; the router questions were not re-run with a real device model.

### Phase 3. Core
- [x] `schema.ts`, `prompts.ts`, `dates.ts` with 60+ vectors, `rules.ts` with sourced six classes
- [x] `fix.ts` with every status; `report.ts`; `style.ts`
- [x] Tests green in random order; coverage above 95% lines

### Phase 4. Firebase layer (web)
- [ ] `firebase.ts` (7.1); replay mode without config
  Open: built and live; the replay voyage is hand written and says so.
- [x] `firestore.rules` and emulator tests for every allow and deny
- [x] `remoteconfig.template.json` committed and deployed

### Phase 5. Bearings and routing
- [ ] `toJpeg`, device bearing, cloud bearing, report-wording model with explicit slow-link handling
  Open: both bearings verified live, 28 November; the report wording call has not run on the real project.
- [ ] Ledger written before each call; counters incremented; recorded-run capture in dev
  Open: built, tested and live; the judge walk still shows the hand written voyage.
- [x] Second-bearing queue with link check, bytes shown, hold toggle
- [x] Unattended run recorded (EVIDENCE.md)
  findings/results/live-2026-11-28.json: offline read, then a fix or cocked hat with nothing touched.

### Phase 6. Product screens and human loop
- [x] `/join`, `/voyage`, `/read`, `/item/:id`, `/report` (PDF), `/ledger`
- [x] Dispute resolution, replace and re-photograph, interruption budget
- [x] Sabotage switches and misbehaving-model tests
  Both models resisted the sticker trap 3 of 3 live.

### Phase 7. Brand and landing
- [x] `DESIGN.md`; mark and wordmark SVG; six artifact card SVGs; compass SVG
- [x] Landing sections 1 to 8 with hover glow and the signature motion
- [x] Night watch theme

### Phase 8. Evaluation
- [ ] `fetch_commons.mjs` run; photos and `LICENSES.csv` committed
  Open: 6 photographs, below the floor; 24 generated images measured as a separate set.
- [ ] Draft truth labels; `review.html`; Kinnoski's 5-minute pass; `truth.jsonl` committed (pre-registration)
  Open: photograph set only; generated set truth was committed before its runs.
- [ ] Dev runs; prompt frozen; held-out run once
  Open: not run on photographs.
- [ ] `score.ts`, `facts.mjs`, `FACTS.json`, CI staleness check; `/proof` page; `EVALUATION.md`
  Open: built, tested and shown on /proof for the generated set; no held-out photograph result.

### Phase 9. Judge door
- [ ] `/judge` steps 1 to 6; guided tour with render mode; caps
  Open: built with per browser caps; the opening voyage is hand written and says so.
- [x] `JUDGE.md`

### Phase 10. Android
- [ ] Project, Firebase, App Check debug and Play Integrity
  Open: debug provider verified on a phone; Play Integrity not exercised.
- [ ] Camera, crop, JPEG, device bearing, Firestore offline write
  Open: capture and upload verified on a phone; no crop step on Android.
- [x] WorkManager cloud bearing; Kotlin core passes shared vectors
  Verified in the owner's phone rehearsal, 28 November.
- [ ] Signed APK release with SHA-256; TEST-MATRIX rows
  Open: debug APK with SHA-256 published as release v1.0.0; it is not signed with a release key.

### Phase 11. Quality gates
- [x] Playwright matrix (9.5) green; screenshots in `docs/screens/`
- [x] axe WCAG 2.2 AA zero violations; zero console errors; Lighthouse targets
- [x] `check_copy.mjs` green; CI: tests, rules tests, vectors, facts staleness, copy check, attribution
  Green on GitHub Actions from Tests #3 onward.

### Phase 12. Ship
- [x] Deploy to Firebase Hosting (final URL); `scripts/reach.mjs` curls every public route
- [ ] Red team rounds until clean (REDTEAM_LOG.md)
  Open: one self review round on the live site; the five role round has not been run.
- [ ] README (12.1) with real screenshots; SDK_SURFACE, LIMITS, SECURITY, PROOF current
  Open: current except the video link.
- [ ] Video: Playwright records the tour in render mode; you write the script and captions; Kinnoski only adds voice or approves captions-only; YouTube link in README and submission
  Open: script and shot list ready (HUMAN_ONLY 1).
- [ ] `SUBMISSION_DEVPOST.md`; Kinnoski submits; tag the commit; freeze the deployment
  Open: written and current (HUMAN_ONLY 3).


