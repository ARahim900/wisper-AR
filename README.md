# wisper-AR

A personal iPhone app: speak in Arabic or English, get clean written text.

- **Transcription** happens on the iPhone, using Apple's built-in speech recognition. Voice never leaves the phone and is never saved.
- **Enhancement** is done by Claude, using your own API key, stored in the iPhone Keychain.
- **Nothing is stored.** No history, no database, no server.

The full plan is in `docs/PLAN.md`.

## Status

| Phase | What | State |
|---|---|---|
| 0, Gate A | Does the iPhone understand Arabic and English on-device? | Done 2026-12-07 (iPhone 17 Pro Max, iOS 27.3). English and Arabic are usable; mixed Arabic and English is not (54% word error rate, 9 of 71 English words kept). See `eval/results/dictation.md` |
| 0, Gate A2 | Which engine handles mixed speech: Whisper on the phone or a cloud engine? | Done 2026-12-07. ElevenLabs Scribe v3: 10% word error rate, every figure kept. Best Whisper setting: 30%, one figure lost. See `eval/results/mixed-engines.md`. Engine decision pending |
| 0, Gate B | Can Claude repair the raw text without changing figures? | Tools built; needs Gate A text and a Claude API key |
| 1 | Working app on the phone (Expo development build, TestFlight) | Not started; starts when both gates pass |
| 2 | Styles, dictionary, right-to-left layout | Not started |
| 3 | Action Button, keyboard | Optional |

## Phase 0 tools

All commands run from the `eval` folder.

```bash
npm ci
```

```bash
npm test
```

Score the text the iPhone produced (put it in `eval/dictated.json`, keyed by clip number):

```bash
npm run eval:score
```

Test the Claude polish on that text (needs Anthropic credentials):

```bash
npm run eval:polish -- --from=dictated
```

Reports are written to `eval/results`.

## Where things are

| Path | Purpose |
|---|---|
| `lib/prompts.ts` | The polish prompt, shared by the tests and the app |
| `eval/DICTATION-TEST.md` | The Gate A test: 20 scripts to dictate into Notes in Airplane Mode |
| `eval/scripts/manifest.json` | The same scripts, as used for scoring |
| `eval/src/score.ts`, `normalise.ts` | Word and character error rates, with Arabic spelling normalisation |
| `eval/src/score-text.ts` | Gate A report |
| `eval/src/polish-eval.ts` | Gate B report: speed, cost and figures kept |
| `eval/src/config.ts` | Claude models and prices |

## Rules for this repository

- Never commit API keys.
- Never commit audio. The tests use text only.
