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
- [ ] `PLATFORM_PROBE.md` complete on laptop and phone (5.1); blocking rule checked
  Open: phone and published laptop requirements recorded; no machine here can run Nano, so a borrowed one is needed (HUMAN_ONLY 1).
- [x] `findings/QUESTIONS.md` committed; hash noted
- [ ] `findings/probe.spec.ts` run; `FINDINGS.md` written
  Open: stubbed runs done; runs with a real device model wait on HUMAN_ONLY 1.

### Phase 3. Core
- [x] `schema.ts`, `prompts.ts`, `dates.ts` with 60+ vectors, `rules.ts` with sourced six classes
- [x] `fix.ts` with every status; `report.ts`; `style.ts`
- [x] Tests green in random order; coverage above 95% lines

### Phase 4. Firebase layer (web)
- [ ] `firebase.ts` (7.1); replay mode without config
  Open: built; the replay voyage is hand written and says so.
- [x] `firestore.rules` and emulator tests for every allow and deny
- [x] `remoteconfig.template.json` committed and deployed

### Phase 5. Bearings and routing
- [ ] `toJpeg`, device bearing, cloud bearing, report-wording model with explicit slow-link handling
  Open: cloud verified live; device model waits on HUMAN_ONLY 1.
- [ ] Ledger written before each call; counters incremented; recorded-run capture in dev
  Open: built, tested and live; no recorded run committed.
- [x] Second-bearing queue with link check, bytes shown, hold toggle
- [ ] Unattended run recorded (EVIDENCE.md)
  Open: shown in browser tests with a stand-in; not recorded on the live project.

### Phase 6. Product screens and human loop
- [x] `/join`, `/voyage`, `/read`, `/item/:id`, `/report` (PDF), `/ledger`
- [x] Dispute resolution, replace and re-photograph, interruption budget
- [ ] Sabotage switches and misbehaving-model tests
  Open: cloud model resisted the trap 3 of 3 live; device model waits on HUMAN_ONLY 1.

### Phase 7. Brand and landing
- [x] `DESIGN.md`; mark and wordmark SVG; six artifact card SVGs; compass SVG
- [x] Landing sections 1 to 8 with hover glow and the signature motion
- [x] Night watch theme

### Phase 8. Evaluation
- [ ] `fetch_commons.mjs` run; photos and `LICENSES.csv` committed
  Open: 6 photographs, below the floor; 24 generated images kept as a separate set.
- [ ] Draft truth labels; `review.html`; Kinnoski's 5-minute pass; `truth.jsonl` committed (pre-registration)
  Open: draft and review page done; optional unless a device is found.
- [ ] Dev runs; prompt frozen; held-out run once
  Open: needs a device model (HUMAN_ONLY 1).
- [ ] `score.ts`, `facts.mjs`, `FACTS.json`, CI staleness check; `/proof` page; `EVALUATION.md`
  Open: built and tested; the held-out result needs a device model.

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
  Open: silent draft and script ready (HUMAN_ONLY 2).
- [ ] `SUBMISSION_DEVPOST.md`; Kinnoski submits; tag the commit; freeze the deployment
  Open: written (HUMAN_ONLY 5).


