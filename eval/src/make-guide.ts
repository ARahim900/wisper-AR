// Writes RECORDING-GUIDE.md from clips/manifest.json, so the guide and the
// scoring always use the same text.  Run: npm run guide

import { writeFileSync } from "node:fs";
import path from "node:path";
import { EVAL_DIR, loadClips } from "./manifest.ts";

const GROUP_LABEL = { english: "English", arabic: "Arabic", mixed: "Mixed" } as const;

const lines: string[] = [
  "# Recording guide: 20 test clips",
  "",
  "These recordings decide which speech engine the app will use. They take about 20 minutes.",
  "",
  "## How to record",
  "",
  "1. Open **Voice Memos** on your iPhone.",
  "2. Record one clip per script below. Speak as you normally would when dictating, at your normal speed. Do not read slowly or carefully.",
  "3. Rename each recording to its clip number: `01`, `02` and so on up to `20`.",
  "4. Clips 19 and 20 repeat earlier scripts. Record them somewhere noisy, such as a plant room or beside a running pump.",
  "5. Send the 20 files by attaching them in this chat, or by adding them to the `eval/clips` folder of the repository.",
  "",
  "## Two rules",
  "",
  "- **If you would say it differently, say it your way**, then tell me the clip number and what you actually said. The scoring only works when the written text matches the spoken words.",
  "- All figures and events below are invented for testing. Do not replace them with real site data.",
  "",
  "## Scripts",
];

for (const clip of loadClips()) {
  lines.push("");
  lines.push(`### Clip ${clip.id}: ${GROUP_LABEL[clip.group]}${clip.noisy ? ", record in a noisy place" : ""}`);
  lines.push("");
  lines.push(clip.group === "english" ? clip.script : `<div dir="rtl">\n\n${clip.script}\n\n</div>`);
}

writeFileSync(path.join(EVAL_DIR, "RECORDING-GUIDE.md"), `${lines.join("\n")}\n`);
console.log("Wrote RECORDING-GUIDE.md");
