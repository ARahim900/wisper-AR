// Phase 0, test 2: how fast and how safe is the AI polish?
//
//   npm run eval:polish
//       polishes the written scripts (use before recordings exist)
//   npm run eval:polish -- --from=transcription --engine=openai:gpt-transcribe
//       polishes what a speech engine actually produced
//   npm run eval:polish -- --styles=clean,email --only=02,16 --models=claude-haiku-5-5

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildPolishRequest,
  STYLES,
  type StyleId,
} from "../../supabase/functions/_shared/prompts.ts";
import {
  CLAUDE_USD_PER_MILLION_TOKENS,
  POLISH_MODELS,
  usdToOmr,
} from "./config.ts";
import { EVAL_DIR, listArg, loadClips, parseArgs, RESULTS_DIR } from "./manifest.ts";
import { checkNumbers, median, type NumberCheck } from "./score.ts";

type Row = {
  model: string;
  servedBy: string;
  clip: string;
  style: StyleId;
  input: string;
  output: string | null;
  firstTextSeconds: number | null;
  totalSeconds: number | null;
  inputTokens: number;
  outputTokens: number;
  stopReason: string | null;
  numbers: NumberCheck | null;
  error: string | null;
};

const client = new Anthropic();
const MAX_TOKENS = 16_000;

async function polish(model: string, system: string, user: string) {
  const started = performance.now();
  let firstText: number | null = null;

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: user }];

  // Dictation is a latency-sensitive, simple edit, so both models run at
  // low effort. Haiku 5.5 also allows thinking to be switched off.
  // Sonnet 5.5 can decline a request on safety grounds; "fallbacks" lets
  // the API answer with another model instead of returning nothing.
  const mark = () => {
    firstText ??= performance.now();
  };

  let message: Anthropic.Message | Anthropic.Beta.BetaMessage;
  if (model === "claude-sonnet-5-5") {
    const stream = client.beta.messages.stream({
      model,
      max_tokens: MAX_TOKENS,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system,
      messages,
    });
    stream.on("text", mark);
    message = await stream.finalMessage();
  } else {
    const stream = client.messages.stream({
      model,
      max_tokens: MAX_TOKENS,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system,
      messages,
    });
    stream.on("text", mark);
    message = await stream.finalMessage();
  }
  const finished = performance.now();

  let text = "";
  for (const block of message.content) {
    if (block.type === "text") text += block.text;
  }
  return {
    text: text.trim(),
    servedBy: message.model,
    stopReason: message.stop_reason,
    firstTextSeconds: firstText === null ? null : (firstText - started) / 1000,
    totalSeconds: (finished - started) / 1000,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
  };
}

function describeError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "API key rejected";
  if (error instanceof Anthropic.RateLimitError) return "rate limited";
  if (error instanceof Anthropic.APIError) return `API error ${error.status}: ${error.message}`;
  return error instanceof Error ? error.message : String(error);
}

const args = parseArgs(process.argv.slice(2));
const onlyClips = listArg(args.only);
const models = listArg(args.models) ?? [...POLISH_MODELS];
const styles = (listArg(args.styles) ?? ["clean", "email"]) as StyleId[];
for (const s of styles) {
  if (!(s in STYLES)) {
    console.error(`Unknown style "${s}". Choose from: ${Object.keys(STYLES).join(", ")}`);
    process.exit(1);
  }
}

const dictionary = (
  JSON.parse(readFileSync(path.join(EVAL_DIR, "dictionary.json"), "utf8")) as { terms: string[] }
).terms;

// Input text: the written scripts, or a speech engine's real output.
const clips = loadClips().filter((c) => !c.noisy && (!onlyClips || onlyClips.includes(c.id)));
const inputs = new Map<string, string>(clips.map((c) => [c.id, c.script]));
let source = "written scripts";
if (args.from) {
  if (!args.engine) {
    console.error("--from needs --engine=<engine id> as well.");
    process.exit(1);
  }
  const saved = JSON.parse(
    readFileSync(path.join(RESULTS_DIR, `${args.from}.json`), "utf8"),
  ) as { rows: { engine: string; clip: string; text: string | null }[] };
  inputs.clear();
  for (const r of saved.rows) {
    if (r.engine === args.engine && r.text && (!onlyClips || onlyClips.includes(r.clip))) {
      inputs.set(r.clip, r.text);
    }
  }
  source = `${args.engine} output`;
}
if (inputs.size === 0) {
  console.error("Nothing to polish.");
  process.exit(1);
}

const rows: Row[] = [];
for (const [clip, input] of inputs) {
  for (const style of styles) {
    const request = buildPolishRequest({ transcript: input, style, dictionary });
    for (const model of models) {
      const row: Row = {
        model,
        servedBy: model,
        clip,
        style,
        input,
        output: null,
        firstTextSeconds: null,
        totalSeconds: null,
        inputTokens: 0,
        outputTokens: 0,
        stopReason: null,
        numbers: null,
        error: null,
      };
      try {
        const result = await polish(model, request.system, request.user);
        row.output = result.text;
        row.servedBy = result.servedBy;
        row.stopReason = result.stopReason;
        row.firstTextSeconds = result.firstTextSeconds;
        row.totalSeconds = result.totalSeconds;
        row.inputTokens = result.inputTokens;
        row.outputTokens = result.outputTokens;
        row.numbers = checkNumbers(input, result.text);
        const kept = `${row.numbers.found}/${row.numbers.expected}`;
        console.log(
          `${clip} ${style.padEnd(8)} ${model.padEnd(18)} ${result.totalSeconds.toFixed(1)}s  figures ${kept}  ${result.stopReason}`,
        );
      } catch (error) {
        row.error = describeError(error);
        console.log(`${clip} ${style.padEnd(8)} ${model.padEnd(18)} FAILED: ${row.error}`);
      }
      rows.push(row);
    }
  }
}

// ---- report ----

const lines: string[] = [];
lines.push("# Polish comparison");
lines.push("");
lines.push(`Run: ${new Date().toISOString()}. Input: ${source}. Styles: ${styles.join(", ")}.`);
lines.push("");
lines.push(
  "\"Figures kept\" counts the numbers from the input that appear unchanged in the output. Anything below full marks needs reading: a style that translates may legitimately write a figure differently, but a changed amount is a failure.",
);
lines.push("");
lines.push(
  "| Model | Runs | Failed | Not finished normally | Figures kept | Median seconds to first text | Median seconds total | Average cost per dictation |",
);
lines.push("|---|---|---|---|---|---|---|---|");
for (const model of models) {
  const mine = rows.filter((r) => r.model === model);
  const ok = mine.filter((r) => r.output !== null);
  const abnormal = ok.filter((r) => r.stopReason !== "end_turn").length;
  const expected = ok.reduce((n, r) => n + r.numbers!.expected, 0);
  const found = ok.reduce((n, r) => n + r.numbers!.found, 0);
  const first = median(ok.filter((r) => r.firstTextSeconds !== null).map((r) => r.firstTextSeconds!));
  const total = median(ok.map((r) => r.totalSeconds!));
  const price = CLAUDE_USD_PER_MILLION_TOKENS[model];
  let cost = "price not set";
  if (price && ok.length > 0) {
    const usd =
      ok.reduce((n, r) => n + r.inputTokens * price.input + r.outputTokens * price.output, 0) /
      1_000_000 /
      ok.length;
    cost = `USD ${usd.toFixed(5)} = OMR ${usdToOmr(usd)}`;
  }
  lines.push(
    `| ${model} | ${ok.length} | ${mine.length - ok.length} | ${abnormal} | ${found} of ${expected} | ${first?.toFixed(2) ?? "n/a"} | ${total?.toFixed(2) ?? "n/a"} | ${cost} |`,
  );
}

lines.push("");
lines.push("## Side by side");
for (const [clip, input] of inputs) {
  lines.push("");
  lines.push(`### Clip ${clip}`);
  lines.push("");
  lines.push(`- **Input:** ${input}`);
  for (const r of rows.filter((x) => x.clip === clip)) {
    const name = `${r.model}, ${STYLES[r.style].label}`;
    if (r.error) {
      lines.push(`- **${name}:** FAILED: ${r.error}`);
      continue;
    }
    const notes: string[] = [];
    if (r.numbers!.missing.length > 0) notes.push(`Missing figures: ${r.numbers!.missing.join(", ")}.`);
    if (r.stopReason !== "end_turn") notes.push(`Stopped with "${r.stopReason}".`);
    if (r.servedBy !== r.model) notes.push(`Answered by ${r.servedBy}.`);
    lines.push(`- **${name}:** ${r.output}${notes.length > 0 ? ` _${notes.join(" ")}_` : ""}`);
  }
}

mkdirSync(RESULTS_DIR, { recursive: true });
writeFileSync(path.join(RESULTS_DIR, "polish.md"), `${lines.join("\n")}\n`);
writeFileSync(path.join(RESULTS_DIR, "polish.json"), `${JSON.stringify({ rows }, null, 2)}\n`);
console.log("\nReport written to results/polish.md");
