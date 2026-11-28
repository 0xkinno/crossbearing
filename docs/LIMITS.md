# Limits

## Not done
- The two bearing comparison has not run on photographs of real labels. The photograph set is 6, below the floor of 30.
- Gemini Nano has run on one laptop only (i7-8650U, Intel UHD 620), which Chrome rates low, with the developer flag that skips Chrome's performance requirement. A reading took 16 to 35 s there. No other device model hardware was tried.
- The live offline test switched the browser's network off through a script. It was not a ship, and not a weak satellite link.
- The Android app runs on a Galaxy A71, which has no on-device model. No Android device reading exists. The cloud reading has run on that phone on a drawn label; camera capture and upload to a shared voyage have run once in the owner's rehearsal; how long the background job waited offline was not recorded. A judge installing the debug APK would need their own debug token registered for cloud readings.
- The report sentence in `PREFER_IN_CLOUD` and the class hint in `PREFER_ON_DEVICE` have not been exercised on the real project.
- The judge walk's voyage is written by hand and says so.
- No iOS app. No vessel has used this.

## The generated image set
- Made by an image generator and marked as such by a signed credential. Not photographs, and cleaner than real labels.
- Its truth was read by the build agent, not reviewed by a person.
- 24 labels, one run per model. Meaning errors were added to the scoring after the runs (`EVALUATION.md`).

## Design limits
- Two models can misread the same label the same way. Nothing here catches that; the officer still signs.
- Two bearings send more labels to a person than the cloud model alone: 10 of 24 against 1 on the test set.
- The date parser reads Western calendar formats. Thai and Minguo calendar years, and a bare year, come back as not readable or wrong calendar, and the officer enters them.
- When a reading contains two dates, code refuses to choose. This was four of Gemini Nano's five unusable answers.
- A punched service tag asks a model to turn holes into a date, which is a harder task than copying text.
- Item rules quote US regulation as an example. They are not regulatory advice.
- On the Android app the officer's confirmation takes the item class's first date meaning; the web app lets the officer choose.
- The Android app shows no report or ledger screen; the bridge laptop has them.
- Photos stay on the device that took them, so a second device sees readings without pictures.
- Global counters can be inflated by a signed in client.
