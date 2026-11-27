# TASK

Ticked only when done and verified. Items that wait on a person point to HUMAN_ONLY.md.

### Phase 0. Repo and guards
- [ ] Create repo, Apache-2.0 LICENSE, `.gitignore` (Section 1.5)
- [ ] `.claude/settings.json`, commit-msg hook, `core.hooksPath`, no-claude workflow (1.2 to 1.4)
- [ ] Verify: a test commit with a co-author trailer is stripped locally and rejected in CI
- [ ] Clone references into `reference/` (Section 15)

### Phase 1. Rules, sponsor, moment (G0 to G2)
- [ ] `RULES_EXTRACT.md`: criteria verbatim, required items, video rules, deadline in WAT, live form fields
- [ ] `SPONSOR_INTEL.md`: hybrid docs, newest releases (Nano 4, TTS, templates, App Check enforcement), depth ladder
- [ ] `MOMENT.md`: Joel, the 40 hours, cited sources (Paris MoU figures, deficiency codes, detention cost, connectivity)
- [ ] Add an optional practitioner-quote item to `HUMAN_ONLY.md` (STCW instructor or serving officer); never wait on it
- [ ] Write `HUMAN_ONLY.md` (Section 0.1) and `DECISIONS.md`
- [ ] `THESIS.md` (Section 3)

### Phase 2. Probe and findings (G5)
- [ ] Firebase project wired; App Check debug token registered; Anonymous Auth; Firestore; Remote Config
- [ ] `probe.html` and Android probe screen built; results captured automatically
- [ ] `PLATFORM_PROBE.md` complete on laptop and phone (5.1); blocking rule checked
- [ ] `findings/QUESTIONS.md` committed; hash noted
- [ ] `findings/probe.spec.ts` run; `FINDINGS.md` written

### Phase 3. Core
- [ ] `schema.ts`, `prompts.ts`, `dates.ts` with 60+ vectors, `rules.ts` with sourced six classes
- [ ] `fix.ts` with every status; `report.ts`; `style.ts`
- [ ] Tests green in random order; coverage above 95% lines

### Phase 4. Firebase layer (web)
- [ ] `firebase.ts` (7.1); replay mode without config
- [ ] `firestore.rules` and emulator tests for every allow and deny
- [ ] `remoteconfig.template.json` committed and deployed

### Phase 5. Bearings and routing
- [ ] `toJpeg`, device bearing, cloud bearing, report-wording model with explicit slow-link handling
- [ ] Ledger written before each call; counters incremented; recorded-run capture in dev
- [ ] Second-bearing queue with link check, bytes shown, hold toggle
- [ ] Unattended run recorded (EVIDENCE.md)

### Phase 6. Product screens and human loop
- [ ] `/join`, `/voyage`, `/read`, `/item/:id`, `/report` (PDF), `/ledger`
- [ ] Dispute resolution, replace and re-photograph, interruption budget
- [ ] Sabotage switches and misbehaving-model tests

### Phase 7. Brand and landing
- [ ] `DESIGN.md`; mark and wordmark SVG; six artifact card SVGs; compass SVG
- [ ] Landing sections 1 to 8 with hover glow and the signature motion
- [ ] Night watch theme

### Phase 8. Evaluation
- [ ] `fetch_commons.mjs` run; photos and `LICENSES.csv` committed
- [ ] Draft truth labels; `review.html`; Kinnoski's 5-minute pass; `truth.jsonl` committed (pre-registration)
- [ ] Dev runs; prompt frozen; held-out run once
- [ ] `score.ts`, `facts.mjs`, `FACTS.json`, CI staleness check; `/proof` page; `EVALUATION.md`

### Phase 9. Judge door
- [ ] `/judge` steps 1 to 6; guided tour with render mode; caps
- [ ] `JUDGE.md`

### Phase 10. Android
- [ ] Project, Firebase, App Check debug and Play Integrity
- [ ] Camera, crop, JPEG, device bearing, Firestore offline write
- [ ] WorkManager cloud bearing; Kotlin core passes shared vectors
- [ ] Signed APK release with SHA-256; TEST-MATRIX rows

### Phase 11. Quality gates
- [ ] Playwright matrix (9.5) green; screenshots in `docs/screens/`
- [ ] axe WCAG 2.2 AA zero violations; zero console errors; Lighthouse targets
- [ ] `check_copy.mjs` green; CI: tests, rules tests, vectors, facts staleness, copy check, attribution

### Phase 12. Ship
- [ ] Deploy to Firebase Hosting (final URL); `scripts/reach.mjs` curls every public route
- [ ] Red team rounds until clean (REDTEAM_LOG.md)
- [ ] README (12.1) with real screenshots; SDK_SURFACE, LIMITS, SECURITY, PROOF current
- [ ] Video: Playwright records the tour in render mode; you write the script and captions; Kinnoski only adds voice or approves captions-only; YouTube link in README and submission
- [ ] `SUBMISSION_DEVPOST.md`; Kinnoski submits; tag the commit; freeze the deployment


