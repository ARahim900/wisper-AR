// One small adapter per speech engine. Request shapes were checked against
// each provider's API reference in December 2026.
//
// Baseline settings only: language hints for Arabic and English, no
// vocabulary hints. Vocabulary hints are a second pass, once the first
// results show which terms each engine gets wrong.

export type AudioInput = {
  bytes: Uint8Array<ArrayBuffer>;
  fileName: string;
  mimeType: string;
  // Only used by the mock engine, which never listens to the audio.
  referenceText: string;
};

export type Engine = {
  id: string;
  // Environment variable that must hold the API key. null means no key needed.
  keyEnv: string | null;
  transcribe(audio: AudioInput): Promise<string>;
};

const TIMEOUT_MS = 120_000;

async function readJson(res: Response, engine: string): Promise<unknown> {
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`${engine} returned HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  return JSON.parse(body);
}

function requireText(value: unknown, engine: string): string {
  if (typeof value !== "string") {
    throw new Error(`${engine}: no transcript text in the response`);
  }
  return value.trim();
}

function openai(model: string, languages: string[] | null): Engine {
  const id = `openai:${model}`;
  return {
    id,
    keyEnv: "OPENAI_API_KEY",
    async transcribe(audio) {
      const form = new FormData();
      form.append("file", new Blob([audio.bytes], { type: audio.mimeType }), audio.fileName);
      form.append("model", model);
      form.append("response_format", "json");
      for (const code of languages ?? []) form.append("languages[]", code);
      const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const json = (await readJson(res, id)) as { text?: unknown };
      return requireText(json.text, id);
    },
  };
}

function elevenlabs(id: string, hintLanguages: boolean): Engine {
  return {
    id,
    keyEnv: "ELEVENLABS_API_KEY",
    async transcribe(audio) {
      const form = new FormData();
      form.append("file", new Blob([audio.bytes], { type: audio.mimeType }), audio.fileName);
      form.append("model_id", "scribe_v3");
      form.append("numbers_format", "digits");
      form.append("tag_audio_events", "false");
      if (hintLanguages) {
        form.append("language_code", "ar");
        form.append("secondary_language_codes", "en");
      }
      const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
        method: "POST",
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "" },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const json = (await readJson(res, id)) as { text?: unknown };
      return requireText(json.text, id);
    },
  };
}

function deepgram(): Engine {
  const id = "deepgram:nova-3-multi";
  return {
    id,
    keyEnv: "DEEPGRAM_API_KEY",
    async transcribe(audio) {
      const url = new URL("https://api.deepgram.com/v1/listen");
      url.searchParams.set("model", "nova-3");
      url.searchParams.set("language", "multi");
      url.searchParams.append("language_hint", "ar");
      url.searchParams.append("language_hint", "en");
      url.searchParams.set("smart_format", "true");
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`,
          "Content-Type": audio.mimeType,
        },
        body: new Blob([audio.bytes], { type: audio.mimeType }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const json = (await readJson(res, id)) as {
        results?: { channels?: { alternatives?: { transcript?: unknown }[] }[] };
      };
      return requireText(json.results?.channels?.[0]?.alternatives?.[0]?.transcript, id);
    },
  };
}

// Pretends to be an engine so the whole pipeline can be checked without
// keys or recordings. It returns the script with a few deliberate faults.
export const mockEngine: Engine = {
  id: "mock",
  keyEnv: null,
  async transcribe(audio) {
    const words = audio.referenceText.split(/\s+/);
    return words.filter((_, i) => i % 9 !== 4).join(" ");
  },
};

export const ENGINES: Engine[] = [
  openai("gpt-transcribe", ["ar", "en"]),
  openai("gpt-4o-transcribe", null),
  openai("gpt-4o-mini-transcribe", null),
  elevenlabs("elevenlabs:scribe_v3", false),
  elevenlabs("elevenlabs:scribe_v3+ar-en", true),
  deepgram(),
];
