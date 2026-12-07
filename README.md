# wisper-AR

A personal iPhone app: speak in Arabic, English or both in one sentence, and get clean written text that is ready to send.

## How it works

| Step | What happens | Where |
|---|---|---|
| 1. Listen | Words appear as you speak (live preview) | On the iPhone, Apple's recogniser, no connection needed |
| 2. Write down | **Accurate mode:** the audio is sent to ElevenLabs Scribe v3, which handles mixed Arabic and English. **Private mode:** the live preview is the text | ElevenLabs, or the iPhone alone |
| 3. Polish | Claude tidies the text in the style you chose. Text only, streamed so the first words show at once | Claude API, your own key |
| 4. Use | Copy or share. Tap another style to polish the same text again | iPhone |

**Nothing is stored.** No history, no database, no server. In Accurate mode the audio sits in a temporary file for a few seconds and is deleted straight after the upload. Your two API keys live in the iPhone Keychain.

Why two modes: the tests showed the iPhone alone gets 54% of words wrong on mixed sentences, against 10% for ElevenLabs (`eval/results/mixed-engines.md`). Private mode stays for single-language or confidential dictation.

## Status

| Phase | What | State |
|---|---|---|
| 0, Gate A | Does the iPhone understand Arabic and English on-device? | Done 2026-12-07 (iPhone 17 Pro Max, iOS 27.3). English and Arabic are usable; mixed is not (54% word error rate). See `eval/results/dictation.md` |
| 0, Gate A2 | Which engine handles mixed speech? | Done 2026-12-07. ElevenLabs Scribe v3: 10% word error rate, every figure kept. Best Whisper setting: 30%. Decision: ElevenLabs by default, the iPhone alone as Private mode |
| 0, Gate B | Can Claude repair the raw text without changing figures? | Tools built; not yet run. Needs a Claude API key |
| 1 | Working app | **Built 2026-12-07, not yet run on an iPhone.** Checked here: types, lint, 36 logic tests, iPhone bundle compiles, browser preview, upload format accepted by ElevenLabs |
| 1 | On your iPhone through TestFlight | Next. Steps below |
| 2 | Speed check on the phone | Next. The app shows its own timings |
| 3 | Action Button, keyboard | Optional |

### Speed targets (not yet measured on the phone)

| Target | Measured |
|---|---|
| Live words less than 1 second behind your speech | Not yet |
| Polished text starts within 2 seconds of tapping stop | Not yet |
| A 30-second dictation fully polished within 5 seconds | Not yet |

After each dictation the app shows three times, counted from your tap on stop: transcript ready, first polished words, finished. If the targets are missed, the next step is ElevenLabs' real-time engine, which has not been tested on mixed speech yet.

## Put it on your iPhone

You need: a computer with Node.js 22 or newer, a free Expo account (expo.dev), and your Apple Developer account. EAS Build has a free tier with a monthly limit; check expo.dev/pricing.

```bash
git clone -b MBdash https://github.com/ARahim900/wisper-AR.git
```

```bash
cd wisper-AR
```

```bash
npm install
```

Link the project to your Expo account (asks you to sign in):

```bash
npx eas-cli@latest init
```

Build in the cloud and send to TestFlight (asks for your Apple sign-in and creates the signing files for you):

```bash
npx testflight
```

When the build is processed, open the TestFlight app on the iPhone and install Wisper AR. Then, in the app's Settings, paste your Claude key and your ElevenLabs key.

The bundle identifier is `com.arahim900.wisperar` (`app.json`). Change it before the first build if you prefer another; it cannot be changed afterwards without creating a new app.

## Develop

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

Design preview in a browser, with sample text in place of the microphone and the two services:

```bash
npm run web
```

## Where things are

| Path | Purpose |
|---|---|
| `src/app/index.tsx` | The dictation screen |
| `src/app/settings.tsx` | Keys, preview language, dictionary, privacy |
| `src/hooks/use-dictation.ts` | The flow: listening, transcribing, polishing, done |
| `src/services/speech.ts` | Apple recogniser, always on-device |
| `src/services/transcribe.ts` | ElevenLabs upload; deletes the audio file afterwards |
| `src/services/polish.ts` | Claude request, streamed |
| `src/services/vault.ts` | API keys in the Keychain |
| `src/services/*.web.ts` | Sample stand-ins for the browser preview only |
| `src/theme.ts` | Every colour, size and text style, from `docs/DESIGN.md` |
| `lib/prompts.ts` | The polish prompt, shared by the app and the tests |
| `lib/claude-stream.ts`, `multipart.ts`, `live-text.ts` | Small logic shared by the app and the tests |
| `eval/` | Phase 0 tests and results; `eval/test/app-logic.test.ts` tests the shared logic |
| `docs/PLAN.md` | The plan and the decisions behind it |

## Rules for this repository

- Never commit API keys.
- Never commit audio. The tests use text only.
