# Limits

## Not done
- On the real project the cloud reading, App Check, sign in, a two device voyage, Remote Config and Hosting have run, all on drawn labels. Offline sync and the unattended queue have not been run against it.
- Gemini Nano has not read a label in this project. Browser tests use a stub device model.
- The Android app runs on a Galaxy A71, which has no on-device model. No Android device reading exists. The cloud reading has run on that phone on a drawn label; camera capture and upload to a shared voyage have run once in the owner's rehearsal; how long the background job waited offline was not recorded. A judge installing the debug APK would need their own debug token registered for cloud readings.
- The evaluation has not run and its photo set is 6, below the floor of 30.
- The judge walk's voyage is written by hand until a recorded run replaces it.
- No iOS app. No vessel has used this.

## The generated image set
- Made by an image generator and marked as such by a signed credential. Not photographs, cleaner than real labels, and read by the cloud model only.
- Its truth was read by the build agent, not reviewed by a person.

## Design limits
- Two models can misread the same label the same way. Nothing here catches that; the officer still signs.
- The date parser reads Western calendar formats. Thai and Minguo calendar years, and a bare year, come back as not readable or wrong calendar, and the officer enters them.
- A punched service tag asks a model to turn holes into a date, which is a harder task than copying text.
- Item rules quote US regulation as an example. They are not regulatory advice.
- On the Android app the officer's confirmation takes the item class's first date meaning; the web app lets the officer choose.
- The Android app shows no report or ledger screen; the bridge laptop has them.
- Photos stay on the device that took them, so a second device sees readings without pictures.
- Global counters can be inflated by a signed in client.
