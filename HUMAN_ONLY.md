# Only you can do these

Deadline: **Monday 30 November 2026, 23:00 WAT**. Aim to submit by **21:00 WAT**.

## Done
GitHub repository and push; Firebase project, apps, AI Logic, Firestore, Anonymous sign in; reCAPTCHA and App Check; deploy sign in; Android phone connected and its debug token registered (its cloud reading was verified on 28 November).

## 1. On-device reading in a GitHub Codespace (about 40 minutes, mostly waiting). Unblocks: the two bearing result

1. Open https://github.com/0xkinno/crossbearing, press the green **Code** button, **Codespaces** tab, the **...** menu, **New with options**.
2. Machine type: **8-core** if offered, otherwise **4-core**. Press **Create codespace**.
3. In the terminal at the bottom, run `bash scripts/nano_codespace.sh` and leave the tab open.
4. If it ends with `Saved .../eval/runs/generated-device-....json`, find that file in the left file list, right click, **Download**, and put it in `eval\runs\` on the laptop. Say "device run saved".
5. If it stops earlier, copy the last 20 lines of the terminal to the agent.
6. Afterwards delete the codespace at https://github.com/codespaces so it does not use free hours.

This route has not been tried before. If it fails, the same script can run on the laptop (`node scripts/nano_run.mjs --download`), which stores the model inside the project in `.chrome-profile\nano`; delete that folder afterwards to free the space.

## 2. Video

Follow `docs\VIDEO_SCRIPT.md`. Under 3 minutes, English, public on YouTube. Send the link.

## 3. Android test build on GitHub (done 28 November)

Published: https://github.com/0xkinno/crossbearing/releases/tag/v1.0.0

## 4. Make the repository public

GitHub > Settings > General > Danger Zone > Change visibility > Public. Check "Apache-2.0" shows in the About panel.

## 5. Devpost

Open the submission form. Send the agent the field names if they differ from `SUBMISSION_DEVPOST.md`. Platform: **Web (Chrome)**; list Android too. Press **Submit** yourself. Do not change the deployed site afterwards.

## Optional

- Unedited camera photographs of real labels in `eval\own\`, reviewed in `eval\review.html` before any model reads them. Useful only together with item 1.
- A quote from a serving officer or STCW instructor, with permission to name their role.
- After judging ends, delete the `a71` debug token in the Firebase console.
