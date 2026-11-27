# Limits

## Not done
- On the real project only the cloud reading, App Check, Remote Config and Hosting have run, on drawn labels. Anonymous sign in is not enabled yet, so shared voyages and counters have run only on the emulators.
- Gemini Nano has not read a label in this project. Browser tests use a stub device model.
- The Android app compiles and its core passes the shared vectors. It has not run on a phone.
- The evaluation has not run and its photo set is 6, below the floor of 30.
- The judge walk's voyage is written by hand until a recorded run replaces it.
- No iOS app. No vessel has used this.

## Design limits
- Two models can misread the same label the same way. Nothing here catches that; the officer still signs.
- The date parser reads Western calendar formats. Thai and Minguo calendar years, and a bare year, come back as not readable or wrong calendar, and the officer enters them.
- A punched service tag asks a model to turn holes into a date, which is a harder task than copying text.
- Item rules quote US regulation as an example. They are not regulatory advice.
- On the Android app the officer's confirmation takes the item class's first date meaning; the web app lets the officer choose.
- The Android app shows no report or ledger screen; the bridge laptop has them.
- Photos stay on the device that took them, so a second device sees readings without pictures.
- Global counters can be inflated by a signed in client.
