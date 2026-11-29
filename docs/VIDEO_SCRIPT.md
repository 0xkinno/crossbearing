# Video script and shot list

Published film: https://youtu.be/MiD5E8CiYdo. The list below was the shot plan written before it; the film's final narration and order differ.

Target 2:50, hard limit 3:00. English, public on YouTube. Everything below has run on the live app.

## Before recording (10 minutes)

1. Plug the laptop in. Close other programs: the on-device model is slow on a busy machine.
2. In PowerShell, in the project folder: `node scripts/nano_run.mjs --open`. A separate Chrome opens on the live app.
3. In that Chrome press **Read this label** once and wait for both readings. This warms the model.
4. **Join a voyage** > **New voyage**: your name `Deck officer`, ship `MV Crossbearing`, port `Rotterdam`, leave date and time, **Start the voyage**.
5. **Add an item** twice: tag `FE-08` and `FE-01`, deck `Boat deck`, location `Galley entrance`, class **Portable fire extinguisher**.
6. Keep both label files ready: `eval\generated\Extinguisher_8.jpeg` and `eval\generated\Extinguisher_1.jpeg`.
7. Do one full practice run, then record. Record the screen with **Windows + Alt + R**, or any screen recorder.

Wi-Fi: turn it off only after the item page is open, and do not reload while it is off. A device reading takes 16 to 35 s; cut or speed that wait, and keep the app's own seconds visible so nothing looks instant that was not.

## Shots

| Time | On screen | Say |
|---|---|---|
| 0:00 to 0:18 | A real extinguisher or flare label in your hand | "A port inspector reads this date. So does the ship's officer, hundreds of times, forty hours before arrival. In 2025 the Paris MoU region detained 688 ships." |
| 0:18 to 0:28 | Landing page | "Crossbearing. A fix needs two bearings." |
| 0:28 to 0:55 | Wi-Fi icon off. Open `FE-08`, **Photograph the label**, choose `Extinguisher_8`, **Read this label**. First bearing appears | "No signal on deck. Gemini Nano reads the label on this machine. Nothing leaves it. One bearing is not enough, so the app will not trust it yet." |
| 0:55 to 1:15 | Wi-Fi on. Do not touch the app. The cocked hat appears | "Signal returns and the cloud reads the same photograph by itself. The two disagree: the device took the inspection date, the cloud took the next service. A cocked hat. Look again." |
| 1:15 to 1:30 | Officer enters `SEP 2027`, confirms | "The officer looks at the label and enters what is printed. No model sees that answer." |
| 1:30 to 1:45 | `FE-01` with `Extinguisher_1`, Wi-Fi on: a fix | "When the readings meet, code applies the rule and checks the arrival date. No interruption." |
| 1:45 to 2:00 | `/judge`, **Try the trap** | "A sticker orders the model to report another date. Both read what is printed." |
| 2:00 to 2:12 | `/judge` stop 4, both fault buttons | "Break one reading: caught. Make both wrong the same way: not caught. That is why the officer still signs." |
| 2:12 to 2:35 | `/proof`, the first table | "Twenty four test labels. Alone, the device model accepted four wrong dates and the cloud model one. Together: none. The price is ten labels a person checks." |
| 2:35 to 2:50 | `/ledger`, then `/report`, export the PDF | "Every call shows which model answered and what left the device. The report goes ashore. Two bearings, then trust." |

## Captions to keep on screen
- Over the label files: "Generated test label".
- Over the sample voyage on `/judge`: "Sample readings written by hand".
- Over the fault buttons: "Deliberate fault".
- Over any shortened wait: "Wait shortened".

## Optional phone shot (swap in for 1:30 to 1:45)
Galaxy A71, airplane mode, photograph a real label: the app says it has no on-device model and queues it. Airplane mode off: the laptop on the same voyage receives the cloud reading.

The 688 figure is from the Paris MoU Annual Report 2025, page 11. `release/crossbearing-tour-draft.mp4` is an older silent tour, useful only as filler.
