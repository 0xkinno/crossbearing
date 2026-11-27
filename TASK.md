# TASK

Ticked only when done and verified. Items that wait on a person point to HUMAN_ONLY.md.

### Phase 0. Repo and guards
- [x] Create repo, Apache-2.0 LICENSE, `.gitignore` (Section 1.5)
- [x] `.claude/settings.json`, commit-msg hook, `core.hooksPath`, no-claude workflow (1.2 to 1.4)
- [ ] Verify: a test commit with a co-author trailer is stripped locally and rejected in CI
  Open: stripped locally and rejected by the check script; the CI result is to be checked (check the Actions tab on GitHub).
- [x] Clone references into `reference/` (Section 15)

### Phase 1. Rules, sponsor, moment (G0 to G2)
- [x] `RULES_EXTRACT.md`: criteria verbatim, required items, video rules, deadline in WAT, live form fields
- [x] `SPONSOR_INTEL.md`: hybrid docs, newest releases (Nano 4, TTS, templates, App Check enforcement), depth ladder
- [x] `MOMENT.md`: Joel, the 40 hours, cited sources (Paris MoU figures, deficiency codes, detention cost, connectivity)
- [x] Add an optional practitioner-quote item to `HUMAN_ONLY.md` (STCW instructor or serving officer); never wait on it
- [x] Write `HUMAN_ONLY.md` (Section 0.1) and `DECISIONS.md`
- [x] `THESIS.md` (Section 3)

### Phase 2. Probe and findings (G5)
- [ ] Firebase project wired; App Check debug token registered; Anonymous Auth; Firestore; Remote Config
  Open: wired, App Check and Remote Config live; enable Anonymous sign in (HUMAN_ONLY).
- [ ] `probe.html` and Android probe screen built; results captured automatically
  Open: both built, not run on real hardware (HUMAN_ONLY 4, 5).
- [ ] `PLATFORM_PROBE.md` complete on laptop and phone (5.1); blocking rule checked
  Open: HUMAN_ONLY 4, 5.
- [x] `findings/QUESTIONS.md` committed; hash noted
- [ ] `findings/probe.spec.ts` run; `FINDINGS.md` written
  Open: stubbed runs done; real project runs wait on HUMAN_ONLY 4.

### Phase 3. Core
- [x] `schema.ts`, `prompts.ts`, `dates.ts` with 60+ vectors, `rules.ts` with sourced six classes
- [x] `fix.ts` with every status; `report.ts`; `style.ts`
- [x] Tests green in random order; coverage above 95% lines

### Phase 4. Firebase layer (web)
- [ ] `firebase.ts` (7.1); replay mode without config
  Open: built; the replay voyage is hand written until HUMAN_ONLY 8.
- [x] `firestore.rules` and emulator tests for every allow and deny
- [x] `remoteconfig.template.json` committed and deployed

### Phase 5. Bearings and routing
- [ ] `toJpeg`, device bearing, cloud bearing, report-wording model with explicit slow-link handling
  Open: built and stub tested; real models wait on HUMAN_ONLY 4.
- [ ] Ledger written before each call; counters incremented; recorded-run capture in dev
  Open: built and tested; recorded run waits on HUMAN_ONLY 8.
- [x] Second-bearing queue with link check, bytes shown, hold toggle
- [ ] Unattended run recorded (EVIDENCE.md)
  Open: HUMAN_ONLY 8.

### Phase 6. Product screens and human loop
- [x] `/join`, `/voyage`, `/read`, `/item/:id`, `/report` (PDF), `/ledger`
- [x] Dispute resolution, replace and re-photograph, interruption budget
- [ ] Sabotage switches and misbehaving-model tests
  Open: switches and trap label built; device model results wait on HUMAN_ONLY 4.

### Phase 7. Brand and landing
- [x] `DESIGN.md`; mark and wordmark SVG; six artifact card SVGs; compass SVG
- [x] Landing sections 1 to 8 with hover glow and the signature motion
- [x] Night watch theme

### Phase 8. Evaluation
- [ ] `fetch_commons.mjs` run; photos and `LICENSES.csv` committed
  Open: 6 photos, below the floor (HUMAN_ONLY 6).
- [ ] Draft truth labels; `review.html`; Kinnoski's 5-minute pass; `truth.jsonl` committed (pre-registration)
  Open: draft and review page done (HUMAN_ONLY 6).
- [ ] Dev runs; prompt frozen; held-out run once
  Open: HUMAN_ONLY 7.
- [ ] `score.ts`, `facts.mjs`, `FACTS.json`, CI staleness check; `/proof` page; `EVALUATION.md`
  Open: built and tested; held-out result waits on HUMAN_ONLY 7.

### Phase 9. Judge door
- [ ] `/judge` steps 1 to 6; guided tour with render mode; caps
  Open: built with per browser caps; opening voyage is not yet a recorded run (HUMAN_ONLY 8).
- [x] `JUDGE.md`

### Phase 10. Android
- [ ] Project, Firebase, App Check debug and Play Integrity
  Open: code and both providers build; the Firebase project is HUMAN_ONLY 5.
- [ ] Camera, crop, JPEG, device bearing, Firestore offline write
  Open: builds; no crop step on Android; not run on a phone (HUMAN_ONLY 5).
- [ ] WorkManager cloud bearing; Kotlin core passes shared vectors
  Open: builds and the Kotlin core passes the vectors; not run on a phone.
- [ ] Signed APK release with SHA-256; TEST-MATRIX rows
  Open: debug APK built with SHA-256; signing is an optional HUMAN_ONLY step.

### Phase 11. Quality gates
- [x] Playwright matrix (9.5) green; screenshots in `docs/screens/`
- [x] axe WCAG 2.2 AA zero violations; zero console errors; Lighthouse targets
- [ ] `check_copy.mjs` green; CI: tests, rules tests, vectors, facts staleness, copy check, attribution
  Open: green locally; CI result to be checked on GitHub.

### Phase 12. Ship
- [x] Deploy to Firebase Hosting (final URL); `scripts/reach.mjs` curls every public route
- [ ] Red team rounds until clean (REDTEAM_LOG.md)
  Open: deployed; full red team round not yet run.
- [ ] README (12.1) with real screenshots; SDK_SURFACE, LIMITS, SECURITY, PROOF current
  Open: written; live and video links wait.
- [ ] Video: Playwright records the tour in render mode; you write the script and captions; Kinnoski only adds voice or approves captions-only; YouTube link in README and submission
  Open: silent draft recorded; HUMAN_ONLY 9.
- [ ] `SUBMISSION_DEVPOST.md`; Kinnoski submits; tag the commit; freeze the deployment
  Open: written; HUMAN_ONLY 10.


