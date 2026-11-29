# For judges

No login and no codes. Hosted: https://crossbearing-46ce2.web.app/judge

## Watch first
[Demo video, 2:50](https://youtu.be/MiD5E8CiYdo).

## 60 seconds
Open `/judge`. Stop 1 shows a voyage of 18 items already decided: two disputes, one expired flare, one liferaft lapsing before arrival. The line under the heading says whether the readings are a recorded model run or written by hand.

## 3 minutes
1. Stop 2: read the drawn flare label live. In Chrome with the Gemini Nano model ready both bearings run; elsewhere you see one bearing and why. Open `/proof` for what both models said on 24 labels.
2. Stop 3: photograph the fire extinguisher nearest you.
3. Stop 4: press "Shift the phone's month", then "Make both wrong the same way". The second is the case two bearings cannot catch.
4. Press "Guided tour" (Space, arrows, Esc).

## 10 minutes, no keys
```
npm ci
npm test
npm run test:rules
npx playwright install chromium firefox
npm run test:e2e
npm run findings
npm run dev
```
`npm run findings` reproduces the router results, including a request leaving the browser in `ONLY_ON_DEVICE` mode. `cd android && ./gradlew :core:test` runs the Kotlin core against the same vectors.

## Both models
With Google Chrome and about 20 GB free, `node scripts/nano_run.mjs --download` fetches the on-device model into the project folder and reads the 24 test images; `node scripts/nano_run.mjs --open` opens the live app in that Chrome.

## Local runs against a real project
Copy `.env.example` to `.env` at the repository root, fill it, set `VITE_APPCHECK_DEBUG=1`, and register the debug token printed in the console under App Check in the Firebase console.
