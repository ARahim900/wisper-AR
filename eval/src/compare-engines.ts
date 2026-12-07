// Mixed-speech comparison: which engine hears Arabic and English in one
// sentence best?
//
// Reads every transcript file in results/transcripts (one JSON file per
// engine setting, keyed by clip number) plus the iPhone dictation in
// dictated.json, scores the mixed clips, and writes
// results/mixed-engines.md.
//
//   npm run eval:compare
//
// A transcript file with a single "all" entry is an unsplit recording. It
// is scored against the mixed scripts joined together, and has no
// per-clip rows.

import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DICTATED_FILE, loadDictated, loadSpokenClips, parseArgs, RESULTS_DIR, type Clip } from "./manifest.ts";
import { tokenise } from "./normalise.ts";
import { mean, score, type Score } from "./score.ts";

type EnglishCheck = { expected: number; found: number; missing: string[] };
type Row = { label: string; script: string; text: string; score: Score; english: EnglishCheck };
type Engine = { name: string; rows: Row[]; whole: boolean };

function pct(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

// The English words in the script (blower, STP, contractor ...) and how
// many of them the engine wrote. This is the user's real concern: English
// terms inside Arabic speech.
function checkEnglish(script: string, text: string): EnglishCheck {
  const wanted = tokenise(script).filter((tok) => /^[a-z]+$/.test(tok));
  const available = new Map<string, number>();
  for (const tok of tokenise(text)) available.set(tok, (available.get(tok) ?? 0) + 1);
  const missing: string[] = [];
  for (const tok of wanted) {
    const left = available.get(tok) ?? 0;
    if (left > 0) available.set(tok, left - 1);
    else missing.push(tok);
  }
  return { expected: wanted.length, found: wanted.length - missing.length, missing };
}

function row(label: string, script: string, text: string): Row {
  return { label, script, text, score: score(script, text), english: checkEnglish(script, text) };
}

function build(name: string, texts: Map<string, string>, clips: Clip[]): Engine | null {
  const whole = texts.get("all");
  if (whole && texts.size === 1) {
    return { name, whole: true, rows: [row("all", clips.map((c) => c.script).join(" "), whole)] };
  }
  const rows = clips.flatMap((c) => {
    const text = texts.get(c.id);
    return text ? [row(c.id, c.script, text)] : [];
  });
  return rows.length > 0 ? { name, whole: false, rows } : null;
}

const args = parseArgs(process.argv.slice(2));
const dir = path.resolve(args.dir ?? path.join(RESULTS_DIR, "transcripts"));
const clips = loadSpokenClips().filter((c) => c.group === "mixed" && !c.noisy);

const engines: Engine[] = [];
const apple = build("apple-on-device", loadDictated(DICTATED_FILE), clips);
if (apple) engines.push(apple);
if (existsSync(dir)) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const engine = build(path.basename(file, ".json"), loadDictated(path.join(dir, file)), clips);
    if (engine) engines.push(engine);
  }
}
if (engines.length < 2) {
  console.error(`Nothing to compare yet: no transcript files in ${dir}`);
  process.exit(1);
}

function total(engine: Engine, pick: (r: Row) => { expected: number; found: number }): string {
  const found = engine.rows.reduce((n, r) => n + pick(r).found, 0);
  const expected = engine.rows.reduce((n, r) => n + pick(r).expected, 0);
  return `${found} of ${expected}`;
}

const lines: string[] = [
  "# Mixed Arabic and English: engine comparison",
  "",
  `Run: ${new Date().toISOString()}`,
  "",
  `Clips ${clips[0]!.id} to ${clips.at(-1)!.id}: Arabic sentences with English terms inside them. Word error rate: 0% is perfect. "English words kept" counts the English words of the script that the engine wrote in English. These figures describe raw text, before Claude repairs it. Read the side-by-side texts before drawing conclusions.`,
  "",
  `Clips ${clips.filter((c) => c.reordered).map((c) => c.id).join(", ")} are scored in the word order they were read aloud (see scripts/as-spoken.json).`,
  "",
  "| Engine | Clips | Word error rate | Character error rate | Figures kept | English words kept |",
  "|---|---|---|---|---|---|",
];
for (const e of engines) {
  lines.push(
    `| ${e.name} | ${e.whole ? "one recording" : e.rows.length} | ${pct(mean(e.rows.map((r) => r.score.wer)))} | ${pct(mean(e.rows.map((r) => r.score.cer)))} | ${total(e, (r) => r.score.numbers)} | ${total(e, (r) => r.english)} |`,
  );
  console.log(
    `${e.name.padEnd(25)} WER ${pct(mean(e.rows.map((r) => r.score.wer))).padStart(6)}  figures ${total(e, (r) => r.score.numbers)}  English words ${total(e, (r) => r.english)}`,
  );
}

lines.push("", "## Side by side");
for (const clip of clips) {
  lines.push("", `### Clip ${clip.id}`, "", `- **Script:** ${clip.script}`);
  for (const e of engines) {
    const r = e.rows.find((x) => x.label === clip.id);
    if (!r) continue;
    const lost = [...r.score.numbers.missing, ...r.english.missing];
    lines.push(`- **${e.name}** (${pct(r.score.wer)}): ${r.text}${lost.length > 0 ? ` **Missing:** ${lost.join(", ")}` : ""}`);
  }
}
for (const e of engines.filter((x) => x.whole)) {
  lines.push("", `### ${e.name}: whole recording`, "", e.rows[0]!.text);
}

mkdirSync(RESULTS_DIR, { recursive: true });
writeFileSync(path.join(RESULTS_DIR, "mixed-engines.md"), `${lines.join("\n")}\n`);
console.log("\nReport written to results/mixed-engines.md");
