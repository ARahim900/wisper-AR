# voice-polish

A personal iPhone app: speak in Arabic, English or both, get clean written text.

Working name only. The full plan is in `docs/PLAN.md`.

## Status

| Phase | What | State |
|---|---|---|
| 0 | Choose the speech engine and polish model by test | Harness built; waiting for recordings and API keys |
| 1 | Working app on the phone (Expo + Supabase) | Not started |
| 2 | Styles, dictionary, history | Not started |
| 3 | Live text while speaking | Optional |
| 4 | Action Button, keyboard | Optional |

## Phase 0: how to run the tests

All commands run from the `eval` folder.

```bash
npm install
```

```bash
npm test
```

Dry run, no keys or recordings needed:

```bash
npm run eval:transcribe -- --mock
```

Real run. Put the recordings in `eval/clips` as `01.m4a` to `20.m4a`, set the keys
you have (`OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `DEEPGRAM_API_KEY`), then:

```bash
npm run eval:transcribe
```

Polish test (needs Anthropic credentials):

```bash
npm run eval:polish
```

Reports are written to `eval/results`.

## Where things are

| Path | Purpose |
|---|---|
| `eval/RECORDING-GUIDE.md` | The 20 scripts to record |
| `eval/clips/manifest.json` | The same scripts, as used for scoring |
| `eval/src/config.ts` | Prices and models; fill in speech prices before reading cost columns |
| `eval/src/engines.ts` | One adapter per speech engine |
| `supabase/functions/_shared/prompts.ts` | The polish prompt, shared by the tests and the future app |

Never put API keys in this repository.
