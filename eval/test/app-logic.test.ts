// Tests for the small pieces of logic the iPhone app shares with this
// folder: reading Claude's streamed reply, building the audio upload and
// handling the live text.

import assert from "node:assert/strict";
import { test } from "node:test";
import { createClaudeStreamParser, type StreamEvent } from "../../lib/claude-stream.ts";
import { createLiveText, formatSeconds, pickLocale, startsRightToLeft } from "../../lib/live-text.ts";
import { buildMultipart } from "../../lib/multipart.ts";

const encoder = new TextEncoder();
const delta = (text: string) =>
  `event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } })}\n\n`;

function feed(chunks: Uint8Array[]): StreamEvent[] {
  const parser = createClaudeStreamParser();
  return chunks.flatMap((chunk) => parser.push(chunk));
}

test("Claude stream: text arrives in order and the stop reason is reported", () => {
  const stream =
    `event: message_start\ndata: {"type":"message_start","message":{}}\n\n` +
    `event: ping\ndata: {"type":"ping"}\n\n` +
    delta("Good ") +
    delta("morning.") +
    `event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}\n\n` +
    `event: message_stop\ndata: {"type":"message_stop"}\n\n`;
  assert.deepEqual(feed([encoder.encode(stream)]), [
    { kind: "text", text: "Good " },
    { kind: "text", text: "morning." },
    { kind: "stop", reason: "end_turn" },
  ]);
});

test("Claude stream: Arabic survives a chunk cut in the middle of a letter", () => {
  const bytes = encoder.encode(delta("الـ STP اليوم فيه مشكلة 0.8"));
  // Cut at every possible byte position; the result must never change.
  for (let cut = 1; cut < bytes.length; cut++) {
    const events = feed([bytes.subarray(0, cut), bytes.subarray(cut)]);
    assert.deepEqual(events, [{ kind: "text", text: "الـ STP اليوم فيه مشكلة 0.8" }], `cut at byte ${cut}`);
  }
});

test("Claude stream: an error message from the service is reported", () => {
  const stream = `event: error\r\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\r\n\r\n`;
  assert.deepEqual(feed([encoder.encode(stream)]), [{ kind: "error", message: "Overloaded" }]);
});

test("Claude stream: thinking and unknown messages are ignored", () => {
  const stream =
    `data: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"hmm"}}\n` +
    `data: not json\n` +
    `: comment\n`;
  assert.deepEqual(feed([encoder.encode(stream)]), []);
});

test("upload body: fields, file bytes and closing marker are in place", () => {
  const audio = new Uint8Array([0, 255, 13, 10, 45, 45]);
  const body = buildMultipart(
    { model_id: "scribe_v3", numbers_format: "digits" },
    { field: "file", filename: "dictation.wav", contentType: "audio/wav", bytes: audio },
    "XYZ",
  );
  const text = new TextDecoder("latin1").decode(body);
  assert.ok(text.startsWith('--XYZ\r\ncontent-disposition: form-data; name="model_id"\r\n\r\nscribe_v3\r\n'));
  assert.ok(text.includes('name="numbers_format"\r\n\r\ndigits\r\n'));
  assert.ok(text.includes('name="file"; filename="dictation.wav"\r\ncontent-type: audio/wav\r\n\r\n'));
  assert.ok(text.endsWith("\r\n--XYZ--\r\n"));
  // The audio bytes are copied unchanged.
  const tail = encoder.encode("\r\n--XYZ--\r\n").length;
  assert.deepEqual([...body.subarray(body.length - tail - audio.length, body.length - tail)], [...audio]);
});

test("live text: interim pieces replace each other, final pieces are kept", () => {
  const live = createLiveText();
  live.add("good", false);
  live.add("good morning", false);
  assert.equal(live.text(), "good morning");
  live.add("Good morning.", true);
  live.add(" quick", false);
  assert.equal(live.text(), "Good morning. quick");
  live.add(" Quick update.", true);
  assert.equal(live.text(), "Good morning. Quick update.");
});

test("text direction follows the first letter, not digits or symbols", () => {
  assert.equal(startsRightToLeft("الـ STP اليوم"), true);
  assert.equal(startsRightToLeft("12. صباح الخير"), true);
  assert.equal(startsRightToLeft("Please tell the team إن"), false);
  assert.equal(startsRightToLeft("2025"), false);
  assert.equal(startsRightToLeft(""), false);
});

test("recogniser language: an installed variant is preferred", () => {
  assert.equal(pickLocale("en", ["ar-SA", "en-US"]), "en-US");
  assert.equal(pickLocale("en", ["en-US", "en-GB"]), "en-GB");
  assert.equal(pickLocale("en", ["en_AU"]), "en-AU");
  assert.equal(pickLocale("ar", ["en-US", "ar-AE"]), "ar-AE");
  assert.equal(pickLocale("ar", []), "ar-SA");
});

test("seconds are shown to one decimal place", () => {
  assert.equal(formatSeconds(3449), "3.4 s");
  assert.equal(formatSeconds(null), "-");
});
