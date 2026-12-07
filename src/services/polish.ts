// Polishing. Sends the transcript (text only, never audio) to Claude and
// reports the reply piece by piece so the first words show at once.
//
// The prompt comes from lib/prompts.ts, the same file the tests use.

import { fetch } from "expo/fetch";

import { createClaudeStreamParser } from "@lib/claude-stream";
import { buildPolishRequest } from "@lib/prompts";

import type { PolishInput } from "./types";

const ENDPOINT = "https://api.anthropic.com/v1/messages";
// The fastest current Claude model. Dictation is a simple edit, so
// thinking is off and effort is low: speed matters more than depth here.
const MODEL = "claude-haiku-5-5";
const TIMEOUT_MS = 60_000;

export async function polish(input: PolishInput): Promise<string> {
  const request = buildPolishRequest({
    transcript: input.transcript,
    style: input.style,
    dictionary: input.dictionary,
  });
  const response = await fetch(ENDPOINT, {
    method: "POST",
    credentials: "omit",
    headers: {
      "x-api-key": input.apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8192,
      stream: true,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: request.system,
      messages: [{ role: "user", content: request.user }],
    }),
    signal: AbortSignal.any([input.signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });

  if (!response.ok || !response.body) {
    throw new Error(await explain(response));
  }

  const parser = createClaudeStreamParser();
  const reader = response.body.getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const event of parser.push(value)) {
      if (event.kind === "text") {
        text += event.text;
        input.onText(text);
      } else if (event.kind === "error") {
        throw new Error(`Claude stopped: ${event.message}`);
      } else if (event.reason === "refusal") {
        throw new Error("Claude declined to edit this text.");
      } else if (event.reason === "max_tokens") {
        throw new Error("The text was too long to polish in one go. The part shown is incomplete.");
      }
    }
  }
  return text.trim();
}

async function explain(response: { status: number; text: () => Promise<string> }): Promise<string> {
  if (response.status === 401) return "Claude did not accept the API key. Check it in Settings.";
  if (response.status === 429) return "Claude is rate-limiting this key. Wait a moment and try again.";
  if (response.status === 529) return "Claude is busy right now. Try again in a moment.";
  let detail = "";
  try {
    detail = (JSON.parse(await response.text()) as { error?: { message?: string } }).error?.message ?? "";
  } catch {
    // No readable detail; the status code is enough.
  }
  return `Claude returned an error (${response.status}). ${detail}`.trim();
}
