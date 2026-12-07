// Gate A scoring: how well did the iPhone's on-device dictation do?
//
// Reads eval/dictated.json (text only, keyed by clip number), compares
// each entry with its script, and writes results/dictation.md.
//
//   npm run eval:score
//   npm run eval:score -- --input=path/to/other.json

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  DICTATED_FILE,
  loadSpokenClips,
  loadDictated,
  parseArgs,
  RESULTS_DIR,
  type Clip,
} from "./manifest.ts";
import { mean, score, type Score } from "./score.ts";

type Row = { clip: Clip; text: string; score: Score };

function pct(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

const args = parseArgs(process.argv.slice(2));
const input = args.input ? path.resolve(args.input) : DICTATED_FILE;
const dictated = loadDictated(input);
const clips = loadSpokenClips();

const rows: Row[] = [];
for (const clip of clips) {
  const text = dictated.get(clip.id);
  if (text) rows.push({ clip, text, score: score(clip.script, text) });
}
const missing = clips.filter((c) => !dictated.has(c.id)).map((c) => c.id);
const unknown = [...dictated.keys()].filter((id) => !clips.some((c) => c.id === id));

if (rows.length === 0) {
  console.error("None of the entries match a clip number (01 to 20).");
  process.exit(1);
}

function summary(label: string, filter: (r: Row) => boolean): string {
  const mine = rows.filter(filter);
  const expected = mine.reduce((n, r) => n + r.score.numbers.expected, 0);
  const found = mine.reduce((n, r) => n + r.score.numbers.found, 0);
  return `| ${label} | ${mine.length} | ${pct(mean(mine.map((r) => r.score.wer)))} | ${pct(mean(mine.map((r) => r.score.cer)))} | ${found} of ${expected} |`;
}

const lines: string[] = [
  "# On-device dictation: how well did the iPhone hear it?",
  "",
  `Run: ${new Date().toISOString()}`,
  "",
  "Word error rate: 0% is perfect; 10% means about one word in ten is wrong. Character error rate is kinder to near-miss spellings. These figures describe the raw text, before Claude repairs it. Read the side-by-side texts before drawing conclusions.",
  "",
  "| Group | Clips | Word error rate | Character error rate | Figures kept |",
  "|---|---|---|---|---|",
  summary("All", () => true),
  summary("English", (r) => r.clip.group === "english" && !r.clip.noisy),
  summary("Arabic", (r) => r.clip.group === "arabic" && !r.clip.noisy),
  summary("Mixed", (r) => r.clip.group === "mixed" && !r.clip.noisy),
  summary("Noisy place", (r) => r.clip.noisy),
];
if (missing.length > 0) {
  lines.push("", `Not dictated yet: ${missing.join(", ")}`);
}
const reordered = clips.filter((c) => c.reordered).map((c) => c.id);
lines.push("", `Clips ${reordered.join(", ")} are scored in the word order they were read aloud (see scripts/as-spoken.json).`);
if (unknown.length > 0) {
  lines.push("", `Ignored, not a clip number: ${unknown.join(", ")}`);
}

lines.push("", "## Side by side");
for (const r of rows) {
  const lost = r.score.numbers.missing;
  lines.push(
    "",
    `### Clip ${r.clip.id} (${r.clip.group}${r.clip.noisy ? ", noisy" : ""}): word error rate ${pct(r.score.wer)}`,
    "",
    `- **Script:** ${r.clip.script}`,
    `- **iPhone:** ${r.text}`,
  );
  if (lost.length > 0) lines.push(`- **Missing figures:** ${lost.join(", ")}`);
}

for (const r of rows) {
  console.log(`${r.clip.id}  ${r.clip.group.padEnd(8)} WER ${pct(r.score.wer).padStart(6)}  figures ${r.score.numbers.found}/${r.score.numbers.expected}`);
}

mkdirSync(RESULTS_DIR, { recursive: true });
writeFileSync(path.join(RESULTS_DIR, "dictation.md"), `${lines.join("\n")}\n`);
console.log("\nReport written to results/dictation.md");
