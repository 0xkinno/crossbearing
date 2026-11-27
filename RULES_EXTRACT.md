# Rules extract

Source: https://firebasehybridaihackathon.devpost.com/rules, read 27 November 2026.

Event: #BuildHybridAI 2026. Deadline: Monday 30 November 2026, 2:00 PM Pacific, which is 23:00 WAT.

## Judging (Stage Two, equally weighted, 1 to 5 each)

> Technological Implementation: How well is the project built, and how effectively does it use Firebase AI Logic hybrid inference as part of the solution?

> Design: Does the project deliver a complete, coherent product experience, not just a technical proof of concept?

> Potential Impact: Does the project make a credible, specific case for solving a real problem for a real audience, and does the solution address it based on what's demonstrated?

> Quality of the Idea: Is this a creative, non-obvious use of Firebase AI Logic, and does the team show genuine understanding of the problem space?

Stage One is pass or fail: all submission requirements, a challenge reasonably addressed, requirements reasonably applied.

## Required

| Item | Where it is met |
|---|---|
| Gen AI app using Firebase AI Logic | `web/src/ai/bearings.ts`, `android/app/src/main/java/app/crossbearing/Bearings.kt` |
| At least one platform: Web (Chrome) with Gemini Nano 4, Android, or iOS | Web (Chrome) primary; Android also |
| App Check (debug tokens accepted) | `web/src/lib/firebase.ts`, `android/app/src/*/java/app/crossbearing/Attestation.kt` |
| Public repository, open source licence visible in About | Apache-2.0, `LICENSE` |
| Firebase AI Logic demonstrably called at runtime in code | the two files above |
| Text description: how Firebase AI Logic is used, features, value | `SUBMISSION_DEVPOST.md` |
| Video, 3 minutes or less, public on YouTube, English | `HUMAN_ONLY.md` |
| Summary of what was built in the period, disclosure of other code | `README.md` Disclosures |
| Platform selection on the form | Web (Chrome) |
| Testing access, free until judging ends | hosted URL and `JUDGE.md` |

Encouraged: a hosted URL; coding agents with Firebase agent skills.

Constraints that shape the build: no third party advertising, logos or trademarks in the submission; commits pushed after the deadline are not evaluated.

## Live form fields

Not read: the Devpost submission form needs the entrant's own sign in. `HUMAN_ONLY.md` asks for them; `SUBMISSION_DEVPOST.md` is written against the standard Devpost fields and the rules above, and must be matched to the live form before submitting.
