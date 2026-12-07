# Plan: voice to polished text, mixed Arabic and English

Last updated 2026-12-07.

## 1. Decisions so far

| Question | Decision | Evidence |
|---|---|---|
| Who uses it | Only you, through TestFlight | Your answer |
| What it does | Dictate in the app, polish, copy or share | Your answer |
| Storage | Keep nothing: no history, no database, no server | Your answer |
| API keys | On the iPhone, in the Keychain | Your answer |
| Can Claude transcribe? | No. The Claude API accepts text, images and PDFs, not audio. Claude polishes text only | Claude documentation, December 2026 |
| Speech engine | Hybrid: ElevenLabs Scribe v3 by default, Apple on-device as Private mode | Gate A and A2 results below; you accepted that voice goes to ElevenLabs in the default mode |
| Speed | Three targets, section 4 | You: "The application should respond immediately" |
| Look | The Apple design guide in `docs/DESIGN.md` | Your upload |

## 2. Test results that drove the engine choice

Same eight mixed scripts, one recording (iPhone 17 Pro Max, iOS 27.3):

| Engine | Word error rate | Figures kept | English words kept |
|---|---|---|---|
| ElevenLabs Scribe v3 | 10.0% | 13 of 13 | 60 of 71 |
| Whisper large-v3, Arabic set, dictionary hint | 30.2% | 12 of 13 | 38 of 71 |
| Whisper turbo, Arabic set, dictionary hint | 35.8% | 12 of 13 | 28 of 71 |
| Apple on-device | 54.3% | 11 of 13 | 9 of 71 |

Single-language dictation on the iPhone alone was good: English 10%, Arabic 11%. Limits: eight clips is a small sample, and the scripts were read, not spontaneous. Full reports: `eval/results`.

## 3. How the app works

```
Tap microphone
  -> Apple recogniser, on the iPhone only: live words on screen
     Accurate mode also keeps the audio in a temporary file (16 kHz WAV)
Tap stop
  -> Accurate: upload the file to ElevenLabs Scribe v3, delete the file, use its text
     Private:  use the live text
  -> Claude Haiku 5.5 (thinking off, low effort), streamed: polished text
  -> Copy, share, or tap another style to polish the same text again
```

| Item | Where it goes | Kept? |
|---|---|---|
| Your voice, Accurate mode | Temporary file on the iPhone for a few seconds, then ElevenLabs | Deleted from the iPhone after upload. ElevenLabs applies its own retention policy; zero-retention is an enterprise option |
| Your voice, Private mode | Stays in the iPhone's memory | No |
| Raw and polished text | Claude API for polishing; shown on screen | Not by the app. Anthropic's API retention terms apply; check them against Muscat Bay IT policy before dictating confidential material |
| API keys | iPhone Keychain, this device only | Until you remove them |
| Mode, style, preview language, dictionary | A small file inside the app | Yes; these are preferences, not dictations |

Safeguards built in:

- Apple recognition is forced on-device. If the phone cannot do it, the app shows an error; it never falls back to Apple's servers.
- If ElevenLabs fails, the app shows the iPhone's own text and says so.
- If there is no Claude key, the app shows the transcript unpolished and says so.
- The prompt tells Claude never to change a figure, and treats the transcript as text to edit, not as instructions.

## 4. Speed targets

| Target | How it is met | Measured on the phone |
|---|---|---|
| Live words less than 1 second behind speech | Apple on-device recogniser | Not yet |
| Polished text starts within 2 seconds of stop | Small audio file, fast Claude model, streaming | Not yet |
| 30-second dictation fully polished within 5 seconds | Same | Not yet |

The app displays the three timings after every dictation. The honest risk: upload time from Oman on mobile data and ElevenLabs processing time are unknown until measured. If the targets are missed, the fallback is ElevenLabs' real-time engine (audio streamed while you speak), which must first be tested for accuracy on mixed speech.

## 5. Stack

| Layer | Choice | Why |
|---|---|---|
| App | Expo SDK 58, React Native, TypeScript | Your existing skills; no Mac needed |
| Styling | Plain StyleSheet with one tokens file (`src/theme.ts`) | Fewest moving parts on a new SDK; one place to change the look |
| Live speech | `expo-speech-recognition`, on-device only | Wraps Apple's recogniser; can keep the audio as a file |
| Transcription | ElevenLabs Scribe v3, one upload per dictation | The engine actually tested |
| Polish | Claude Haiku 5.5 over plain HTTPS with streaming | One request; no SDK needed on the phone |
| Keys | `expo-secure-store` | iOS Keychain |
| Build | EAS Build to TestFlight | Cloud build and signing |
| Backend | None | Nothing to host, secure or pay for |

## 6. What is left

| Step | Needs |
|---|---|
| Gate B: run the polish test on the ElevenLabs transcripts (figures kept, STP and as-built repaired, cost per dictation) | Your Claude API key through the secure form |
| First TestFlight build | Expo account and Apple sign-in; steps in `README.md` |
| On-phone check: permissions, live text, both modes, the three speed targets | The installed app and both keys |
| Fix what the phone check finds | Your notes or screenshots |
| Optional: real-time engine, Action Button shortcut, keyboard extension | Decide after the speed check |

## 7. Known limits

- The live preview listens in one language at a time (Arabic or English, set in Settings). On mixed speech it is rough; in Accurate mode it is replaced when you stop.
- Scribe slips seen in the test: "SDP" for STP, "asphalt drawing" for as-built drawings. The dictionary and Claude are meant to repair these; Gate B will show whether they do.
- The app has not run on an iPhone yet. Speech, permissions and timings can only be verified there.
