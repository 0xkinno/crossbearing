# Only you can do these

Deadline: **Monday 30 November 2026, 23:00 WAT**. Aim to submit by **21:00 WAT**.

## Done
GitHub repository and push; Firebase project, apps, AI Logic, Firestore, Anonymous sign in; reCAPTCHA and App Check; deploy sign in; Android phone connected and its debug token registered (its cloud reading was verified on 28 November).

## 1. Recommended: borrow a capable computer for 20 minutes. Unblocks: the two bearing result

Any Windows or Mac laptop with 16 GB RAM and 4 cores, or more than 4 GB of graphics memory, with 22 GB free disk and Chrome 148 or later ([Chrome's requirements](https://developer.chrome.com/docs/ai/prompt-api)). This laptop and the Galaxy A71 do not qualify.

1. On it, open https://crossbearing-46ce2.web.app/probe.html and press **Run the probe**. Wait for "Finished". Continue only if it says the model read the label.
2. Copy the folder `eval\generated` to that computer.
3. Open https://crossbearing-46ce2.web.app/eval.html, press **1**, choose all 24 images, press **3**, then **4**.
4. Put the probe file in `findings\results\` and the run file in `eval\runs\`, then say "device run saved".

## 2. Video

Follow `docs\VIDEO_SCRIPT.md`. Under 3 minutes, English, public on YouTube. Send the link.

## 3. Android test build on GitHub (5 minutes)

1. Open https://github.com/0xkinno/crossbearing/releases/new
2. Tag `v1.0.0`. Title `Crossbearing Android 1.0.0`.
3. Attach `release\crossbearing-1.0.0-debug.apk` and its `.sha256` file.
4. Description: "Debug build. The cloud reading needs the device's App Check debug token to be registered in the project, so use the web app for cloud readings." Press **Publish release**.

## 4. Make the repository public

GitHub > Settings > General > Danger Zone > Change visibility > Public. Check "Apache-2.0" shows in the About panel.

## 5. Devpost

Open the submission form. Send the agent the field names if they differ from `SUBMISSION_DEVPOST.md`. Platform: **Web (Chrome)**; list Android too. Press **Submit** yourself. Do not change the deployed site afterwards.

## Optional

- Unedited camera photographs of real labels in `eval\own\`, reviewed in `eval\review.html` before any model reads them. Useful only together with item 1.
- A quote from a serving officer or STCW instructor, with permission to name their role.
- After judging ends, delete the `a71` debug token in the Firebase console.
