# Only you can do these

Deadline: **Monday 30 November 2026, 23:00 WAT**. Aim to submit by **21:00 WAT**.

Do them in this order. Each says what to do, where to click, what to send back and what it unblocks.

Blocking rule (the build instruction, 5.1): whether this laptop or the phone can run Gemini Nano with image input is **not yet confirmed**. Item 4 settles it.

---

## 1. GitHub repository (3 minutes). Unblocks: push, CI, submission

1. Open https://github.com/new while signed in as `0xkinno`.
2. Name `crossbearing`. Public. Leave "Add a README", ".gitignore" and "license" all **off**. Create.
3. Open https://github.com/settings/emails. Tick "Keep my email addresses private". Copy the address that looks like `12345678+0xkinno@users.noreply.github.com`.
4. Send both in chat: the repository URL and that address.

The agent then rewrites the author address on the unpushed commits (so GitHub credits them to you) and pushes. A browser window may ask you to sign in to GitHub once.

## 2. Firebase project (15 minutes). Unblocks: cloud bearing, App Check, sync, deploy, evaluation

1. https://console.firebase.google.com then **Create a project**. Name `crossbearing`. Google Analytics **off**. Stay on the free **Spark** plan.
2. Project overview, the **Web** icon `</>`. Nickname `web`. Tick **Also set up Firebase Hosting**. Register. Copy the `firebaseConfig` block.
3. Left menu **AI Services > AI Logic > Get started**. Choose **Gemini Developer API**. Enable.
4. **Build > Authentication > Get started > Sign-in method > Anonymous > Enable > Save**.
5. **Build > Firestore Database > Create database**. Location `eur3`. **Production mode**. Create.
6. reCAPTCHA key: https://console.cloud.google.com/security/recaptcha (top bar: pick the same project). **Create key**. Name `crossbearing-web`. Platform **Website**. Add domains `YOUR-PROJECT-ID.web.app`, `YOUR-PROJECT-ID.firebaseapp.com`, `localhost`. Leave checkbox challenge off. Create. Copy the **key ID**.
7. Firebase console **Build > App Check > Apps** tab. Click the web app, choose **reCAPTCHA Enterprise**, paste the key ID, Save.
8. Project overview, **Add app > Android**. Package name `app.crossbearing`. Register. Skip the `google-services.json` step but copy the **App ID** (starts `1:...:android:...`) from Project settings.

Send in chat: `apiKey`, `authDomain`, `projectId`, web `appId`, the reCAPTCHA key ID, the Android App ID.

## 3. Let this computer deploy (2 minutes). Unblocks: the live URL

Run this and sign in in the browser window that opens:

```powershell
cd C:\Users\hp\Downloads\CROSSBEARING; $env:XDG_CONFIG_HOME="$PWD\.tools\config"; npx --yes firebase-tools@13.35.1 login
```

Then say "logged in". The agent deploys rules, Remote Config and Hosting and checks every route.

## 4. Gemini Nano in Chrome on the laptop (10 minutes plus a download). Unblocks: PLATFORM_PROBE, real findings, evaluation

1. In Chrome open `chrome://flags/#optimization-guide-on-device-model`, set **Enabled BypassPerfRequirement**.
2. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set **Enabled**. Relaunch Chrome.
3. After item 2 is done and the agent says the site is live, open `https://YOUR-PROJECT-ID.web.app/probe.html`, press **Run the probe**, wait for the download, press **Download results**.
4. The first time, App Check may refuse a localhost run. On the live site it should pass.
5. Move the downloaded `crossbearing-probe.json` into `C:\Users\hp\Downloads\CROSSBEARING\findings\results\`.

If the probe says `unavailable`, tell the agent. A borrowed machine is then needed for the device runs.

## 5. Phone (10 minutes). Unblocks: Android probe, TEST-MATRIX, video

1. On the phone: Settings > About phone > tap **Build number** seven times. Settings > Developer options > **USB debugging** on.
2. Plug it into the laptop and accept the prompt on the phone.
3. Say "phone connected". The agent rebuilds the APK with your project, installs it, and reads the probe.
4. In Firebase console **App Check > Apps >** the Android app **> menu > Manage debug tokens > Add**: paste the token the agent shows you from the phone's log.

## 6. Truth review (5 minutes now, 25 more if you add photos). Unblocks: the headline number

Only **6** usable public photos were found. The floor for a credible result is 30, so please photograph real labels: 24 or more dated labels near you (fire extinguisher service tags, expiry stickers on first aid kits or gas cylinders). Date must be readable at full size, no faces.

1. Put your photos in `C:\Users\hp\Downloads\CROSSBEARING\eval\own\` and say "photos added". The agent drafts their truth rows.
2. Double click `C:\Users\hp\Downloads\CROSSBEARING\eval\review.html`. For each photo press **Y** (draft is right), **E** (fix it, then Save edit) or **S** (cannot read). Click the photo to zoom.
3. Press **Download truth.jsonl** and move it into `C:\Users\hp\Downloads\CROSSBEARING\eval\`.
4. Say "truth ready". The agent commits it **before** any model reads a photo.

Do not run item 7 before that commit.

## 7. Evaluation run (10 to 20 minutes, unattended). Needs 2, 4 and 6

1. Open `https://YOUR-PROJECT-ID.web.app/eval.html` in Chrome.
2. Press 1, choose every photo (button 2) from `eval\photos` and `eval\own`, press 3, leave the tab in front.
3. Press 4 and move the downloaded `run-*.json` into `C:\Users\hp\Downloads\CROSSBEARING\eval\runs\`. Say "run saved".

## 8. One real voyage for the judge door (5 minutes). Needs 2 and 4

On the live site: **Join a voyage > New voyage**, add 4 items, photograph their labels (turn Wi-Fi off for the first two, then on). Open **Ledger > Download this run as a record**. Move the file into the project folder and say "record saved". It replaces the hand-written sample on `/judge`, labelled as a recorded live run. Take a screenshot of the ledger and of Firebase console **App Check > APIs** while you are there.

## 9. Video (30 to 45 minutes). Needs 3, 4 and 5

`release\crossbearing-tour-draft.mp4` is a silent draft of the web tour. Script and shot list: `docs\VIDEO_SCRIPT.md`. Record the phone shots, read the script (or ask for captions only), keep it **under 3:00**, upload to YouTube as **Public**, send the link.

## 10. Devpost (20 minutes)

1. Join https://firebasehybridaihackathon.devpost.com, open the submission form, and paste the field names in chat so the text can be matched exactly.
2. Copy from `SUBMISSION_DEVPOST.md`. Platform: **Web (Chrome)**; list Android too.
3. Press **Submit** yourself. After that, do not change the deployed site.

## Optional

- A quote from a serving officer or STCW instructor, with permission to name their role. Send the exact words. Nothing waits on this.
- A signed release APK (the debug APK is the testable one; Play Integrity rejects sideloaded builds). Make your own key, with a password only you know:

```powershell
keytool -genkeypair -v -keystore C:\Users\hp\Downloads\CROSSBEARING\android\keystore\release.jks -alias crossbearing -keyalg RSA -keysize 2048 -validity 10000
```

Then add `release.storeFile`, `release.storePassword`, `release.keyAlias` and `release.keyPassword` to `android\local.properties` (never committed) and say so. Create the `keystore` folder first.
