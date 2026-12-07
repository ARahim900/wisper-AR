// Phase 0, test 1: which speech engine understands your recordings best?
//
//   npm run eval:transcribe                 all engines that have a key set
//   npm run eval:transcribe -- --mock       dry run, no keys or audio needed
//   npm run eval:transcribe -- --only=11,12 --engines=deepgram:nova-3-multi

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SPEECH_USD_PER_MINUTE, usdToOmr } from "./config.ts";
import { ENGINES, mockEngine, type Engine } from "./engines.ts";
import {
  findAudio,
  listArg,
  loadClips,
  parseArgs,
  RESULTS_DIR,
  type Clip,
} from "./manifest.ts";
import { mean, median, score, type Score } from "./score.ts";

type Row = {
  engine: string;
  clip: string;
  group: Clip["group"];
  noisy: boolean;
  audioSeconds: number | null;
  seconds: number | null;
  text: string | null;
  error: string | null;
  score: Score | null;
};

function audioSeconds(filePath: string): number | null {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
      { encoding: "utf8" },
    );
    const value = Number.parseFloat(out);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null; // ffprobe not installed: cost per dictation cannot be shown
  }
}

function pct(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

const args = parseArgs(process.argv.slice(2));
const mock = args.mock === "true";
const onlyClips = listArg(args.only);
const onlyEngines = listArg(args.engines);

const clips = loadClips().filter((c) => !onlyClips || onlyClips.includes(c.id));

let engines: Engine[] = mock ? [mockEngine] : ENGINES;
if (onlyEngines) engines = engines.filter((e) => onlyEngines.includes(e.id));
const skipped = engines.filter((e) => e.keyEnv && !process.env[e.keyEnv]);
engines = engines.filter((e) => !skipped.includes(e));

for (const e of skipped) {
  console.log(`Skipping ${e.id}: ${e.keyEnv} is not set`);
}
if (engines.length === 0) {
  console.error("No engine to run. Set at least one API key, or use --mock.");
  process.exit(1);
}

const rows: Row[] = [];
const missingAudio: string[] = [];

for (const clip of clips) {
  const audio = findAudio(clip.id);
  if (!audio && !mock) {
    missingAudio.push(clip.id);
    continue;
  }
  const bytes = audio ? new Uint8Array(readFileSync(audio.filePath)) : new Uint8Array();
  const duration = audio ? audioSeconds(audio.filePath) : null;

  for (const engine of engines) {
    const started = performance.now();
    const row: Row = {
      engine: engine.id,
      clip: clip.id,
      group: clip.group,
      noisy: clip.noisy,
      audioSeconds: duration,
      seconds: null,
      text: null,
      error: null,
      score: null,
    };
    try {
      row.text = await engine.transcribe({
        bytes,
        fileName: audio?.fileName ?? `${clip.id}.m4a`,
        mimeType: audio?.mimeType ?? "audio/mp4",
        referenceText: clip.script,
      });
      row.seconds = (performance.now() - started) / 1000;
      row.score = score(clip.script, row.text);
      console.log(
        `${clip.id}  ${engine.id.padEnd(30)} WER ${pct(row.score.wer).padStart(6)}  ${row.seconds.toFixed(1)}s`,
      );
    } catch (error) {
      row.error = error instanceof Error ? error.message : String(error);
      // "fetch failed" alone says nothing; the cause names the real problem.
      if (error instanceof Error && error.cause instanceof Error) {
        row.error += ` (${error.cause.message})`;
      }
      console.log(`${clip.id}  ${engine.id.padEnd(30)} FAILED: ${row.error}`);
    }
    rows.push(row);
  }
}

// ---- report ----

function werFor(engineRows: Row[], filter: (r: Row) => boolean): string {
  const values = engineRows.filter((r) => r.score && filter(r)).map((r) => r.score!.wer);
  return pct(mean(values));
}

const lines: string[] = [];
lines.push("# Speech engine comparison");
lines.push("");
lines.push(`Run: ${new Date().toISOString()}${mock ? " (MOCK RUN: not real engine results)" : ""}`);
lines.push("");
lines.push(
  "Word error rate (WER): 0% is perfect; 10% means about one word in ten is wrong. It is a guide, not a verdict. Read the side-by-side texts below before choosing.",
);
lines.push("");
lines.push(
  "| Engine | Clips | Failed | WER all | English | Arabic | Mixed | Noisy | Figures kept | Median seconds | Cost per minute |",
);
lines.push("|---|---|---|---|---|---|---|---|---|---|---|");

for (const engine of engines) {
  const mine = rows.filter((r) => r.engine === engine.id);
  const ok = mine.filter((r) => r.score);
  const expected = ok.reduce((n, r) => n + r.score!.numbers.expected, 0);
  const found = ok.reduce((n, r) => n + r.score!.numbers.found, 0);
  const med = median(ok.map((r) => r.seconds!));
  const price = SPEECH_USD_PER_MINUTE[engine.id] ?? null;
  const cost = price === null ? "price not set" : `USD ${price.toFixed(4)} = OMR ${usdToOmr(price)}`;
  lines.push(
    [
      "",
      engine.id,
      String(ok.length),
      String(mine.length - ok.length),
      werFor(mine, () => true),
      werFor(mine, (r) => r.group === "english" && !r.noisy),
      werFor(mine, (r) => r.group === "arabic" && !r.noisy),
      werFor(mine, (r) => r.group === "mixed" && !r.noisy),
      werFor(mine, (r) => r.noisy),
      `${found} of ${expected}`,
      med === null ? "n/a" : med.toFixed(1),
      cost,
      "",
    ].join(" | ").trim(),
  );
}

if (skipped.length > 0) {
  lines.push("");
  lines.push(`Not tested (no API key): ${skipped.map((e) => e.id).join(", ")}`);
}
if (missingAudio.length > 0) {
  lines.push("");
  lines.push(`No recording found for clips: ${missingAudio.join(", ")}`);
}

lines.push("");
lines.push("## Side by side");
for (const clip of clips) {
  const mine = rows.filter((r) => r.clip === clip.id);
  if (mine.length === 0) continue;
  lines.push("");
  lines.push(`### Clip ${clip.id} (${clip.group}${clip.noisy ? ", noisy" : ""})`);
  lines.push("");
  lines.push(`- **Script:** ${clip.script}`);
  for (const r of mine) {
    if (r.error) {
      lines.push(`- **${r.engine}:** FAILED: ${r.error}`);
      continue;
    }
    const missing = r.score!.numbers.missing;
    const flag = missing.length > 0 ? ` Missing figures: ${missing.join(", ")}.` : "";
    lines.push(`- **${r.engine}** (WER ${pct(r.score!.wer)}): ${r.text}${flag}`);
  }
}

mkdirSync(RESULTS_DIR, { recursive: true });
const stem = mock ? "transcription-mock" : "transcription";
writeFileSync(path.join(RESULTS_DIR, `${stem}.md`), `${lines.join("\n")}\n`);
writeFileSync(path.join(RESULTS_DIR, `${stem}.json`), `${JSON.stringify({ rows }, null, 2)}\n`);
console.log(`\nReport written to results/${stem}.md`);
