// Reads Claude's streamed reply as it arrives from the network.
//
// Claude sends the reply as lines of text ("server-sent events"). Each
// "data:" line holds one small JSON message. This file turns the raw
// bytes into three simple events: new text, the stop reason, or an error.
//
// One file, no imports, so the app and the tests use the same code.
//
// Why bytes and not text: an Arabic letter is two bytes, and the network
// can cut a chunk between them. Lines are therefore split on the newline
// byte first, and only whole lines are decoded.

export type StreamEvent =
  | { kind: "text"; text: string }
  | { kind: "stop"; reason: string | null }
  | { kind: "error"; message: string };

const NEWLINE = 10;

export function createClaudeStreamParser() {
  let pending = new Uint8Array(0);
  const decoder = new TextDecoder();

  function readLine(line: string): StreamEvent | null {
    if (!line.startsWith("data:")) return null;
    let message: any;
    try {
      message = JSON.parse(line.slice(5).trim());
    } catch {
      return null;
    }
    if (message?.type === "content_block_delta" && message.delta?.type === "text_delta") {
      return { kind: "text", text: String(message.delta.text ?? "") };
    }
    if (message?.type === "message_delta" && message.delta && "stop_reason" in message.delta) {
      return { kind: "stop", reason: message.delta.stop_reason ?? null };
    }
    if (message?.type === "error") {
      return { kind: "error", message: String(message.error?.message ?? "Claude reported an error") };
    }
    return null;
  }

  return {
    // Give it each chunk as it arrives. It returns the events completed
    // by that chunk, which may be none.
    push(chunk: Uint8Array): StreamEvent[] {
      const joined = new Uint8Array(pending.length + chunk.length);
      joined.set(pending, 0);
      joined.set(chunk, pending.length);

      const events: StreamEvent[] = [];
      let lineStart = 0;
      for (let i = 0; i < joined.length; i++) {
        if (joined[i] !== NEWLINE) continue;
        const line = decoder.decode(joined.subarray(lineStart, i)).replace(/\r$/, "");
        const event = readLine(line);
        if (event) events.push(event);
        lineStart = i + 1;
      }
      pending = joined.slice(lineStart);
      return events;
    },
  };
}
