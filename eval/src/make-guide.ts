// Writes DICTATION-TEST.md from scripts/manifest.json, so the guide and
// the scoring always use the same text.  Run: npm run guide

import { writeFileSync } from "node:fs";
import path from "node:path";
import { EVAL_DIR, loadClips } from "./manifest.ts";

const GROUP_LABEL = { english: "English keyboard", arabic: "Arabic keyboard", mixed: "Arabic keyboard" } as const;

const lines: string[] = [
  "# Dictation test: can your iPhone do this on its own?",
  "",
  "This test answers one question before any app is built: does your iPhone understand your Arabic and English **without an internet connection**? It takes about 20 minutes. Nothing is recorded; only the text is kept.",
  "",
  "## Set up (once)",
  "",
  "1. **Settings > General > Keyboard > Keyboards**: add **Arabic** if it is not there.",
  "2. **Settings > General > Keyboard**: switch on **Enable Dictation**. Under **Dictation Languages**, make sure Arabic and English are ticked.",
  "3. Stay on Wi-Fi for five minutes so the phone can download the languages.",
  "4. Switch on **Airplane Mode**. This is the point of the test: with no connection, any text that appears was produced on the phone.",
  "",
  "If a menu name is different on your iOS version, search for \"Dictation\" in Settings.",
  "",
  "## Two-minute check first",
  "",
  "In Airplane Mode, open **Notes**, choose the Arabic keyboard, tap the microphone and say one Arabic sentence.",
  "",
  "- **Text appears:** Arabic works on your phone without a connection. Carry on with the full test.",
  "- **The microphone is grey or nothing appears:** stop and tell me. That is a valid result and it saves you the full test.",
  "",
  "## If your iPhone is on iOS 27",
  "",
  "- iOS 27 added an advanced dictation option for English on some models, and it is off by default. If you see it, leave it **off** for this test and tell me whether your phone has it. It is not yet confirmed that an app can use it, so the test should measure the standard recogniser.",
  "- A beta version of iOS is fine for this test, but results can change when the final version arrives. Tell me if yours is a beta.",
  "",
  "## Dictate",
  "",
  "1. Open **Notes** and start a new note.",
  "2. For each clip below: type the clip number, choose the keyboard shown, tap the microphone and say the script at your normal speed.",
  "3. **Do not correct anything.** Mistakes are what we are measuring.",
  "4. Clips 19 and 20 repeat earlier scripts. Say them somewhere noisy, such as a plant room.",
  "5. Switch Airplane Mode off, copy the whole note and paste it into the chat.",
  "",
  "Please also tell me your iPhone model and iOS version (**Settings > General > About**).",
  "",
  "## If something does not work",
  "",
  "- **The microphone is grey or nothing appears on the Arabic keyboard in Airplane Mode:** Arabic is not available on-device on your phone. Stop and tell me; that is a valid result and we decide the next step together.",
  "- **You would say a line differently:** say it your way and tell me the clip number and what you said.",
  "",
  "All figures and events in the scripts are invented for testing.",
  "",
  "## Scripts",
];

for (const clip of loadClips()) {
  lines.push("");
  lines.push(`### Clip ${clip.id}: ${GROUP_LABEL[clip.group]}${clip.noisy ? ", in a noisy place" : ""}`);
  lines.push("");
  lines.push(clip.group === "english" ? clip.script : `<div dir="rtl">\n\n${clip.script}\n\n</div>`);
}

writeFileSync(path.join(EVAL_DIR, "DICTATION-TEST.md"), `${lines.join("\n")}\n`);
console.log("Wrote DICTATION-TEST.md");
