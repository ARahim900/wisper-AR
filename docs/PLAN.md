# Development plan: personal voice-to-polished-text app for iPhone

## 1. Context

You want an iPhone app that listens to your voice, turns it into text quickly, and uses AI to improve tone and language. Your answers fixed the scope:

| Decision | Your answer | Effect on the plan |
|---|---|---|
| Languages | Arabic and English, mixed | Engine must handle switching inside one sentence; chosen by test, not by reputation |
| Where text goes | In-app first | Dictate, polish, copy or share. Keyboard is a later, optional phase |
| Audience | Only you | TestFlight install, one sign-in, no billing, no public App Review |
| Privacy | Cloud is fine | Simplest build and best accuracy; audio is not stored after transcription |

Working folder name: `voice-polish` (a placeholder; rename freely).

## 2. Two points where I am steering you away from the brief

1. **"Real time" word-by-word is not version 1.** The AI polish needs the whole sentence before it can fix tone, so live words add complexity without improving the result. Version 1 shows raw text about two seconds after you stop speaking, then the polished text streams in. True live streaming is Phase 3, once the core is proven.
2. **The engine is not chosen yet, on purpose.** Mixed Gulf Arabic and English is the hardest case for speech engines, and vendor claims are unreliable for it. Phase 0 tests three or four engines on your own recordings and picks the winner on evidence.

## 3. Recommended stack (and why)

| Layer | Choice | Why this is the simple, robust option |
|---|---|---|
| App | Expo (React Native) + TypeScript | Same React and TypeScript you already use; no Swift needed for Phases 0 to 3 |
| Styling | NativeWind | Tailwind class names in a mobile app; nothing new to learn |
| Builds | EAS Build + TestFlight | Builds run in the cloud, so a Mac is not required; your Apple Developer account is all it needs |
| Backend | Supabase Edge Functions | API keys stay on the server, never inside the app; you already know Supabase |
| Sign-in | Supabase Auth, one account | Stops anyone else spending your API credit |
| Data | Supabase Postgres with row-level security | History, dictionary and styles; text only, no audio kept |
| Speech-to-text | Decided in Phase 0 | Candidates: OpenAI transcribe models, ElevenLabs Scribe, Soniox, Deepgram |
| AI polish | Claude, streamed (`claude-haiku-5-5` for speed; `claude-sonnet-5-5` for heavier rewrites) | Fast enough to feel instant; model choice confirmed by test in Phase 0 |

## 4. How it works

```
iPhone app (Expo)
  1. Record audio (AAC, mono, 16 kHz); auto-stop on silence
  2. Upload  ->  Edge Function "transcribe"  ->  speech engine  ->  raw text
  3. Raw text ->  Edge Function "polish"     ->  Claude (streamed) -> polished text
  4. Save raw + polished text to Supabase; copy polished text to clipboard
```

Design rules that protect quality:

- **Raw and polished text are both kept and shown.** You can always see what the AI changed.
- **The polish prompt treats your speech as text to edit, never as instructions to follow**, and must not add facts.
- **Numbers, units, names and reference codes are preserved exactly** (for example OMR to 3 decimals, kWh_th, tag numbers).
- **Personal dictionary** (STP, MBR, AMC, contractor and place names) is passed to both the speech engine and the polish step.
- **British spelling** in English output.
- **Language rule per style:** keep each part as spoken, or all English, or all Arabic (formal).

## 5. Phases

Durations are my estimates for part-time work, not commitments.

### Phase 0: prove the engine (2 to 3 days)
- You record 20 short clips on your iPhone: English, Arabic, mixed, with numbers and units, some in a noisy plant room.
- I build a small test script that runs each clip through each candidate engine and each Claude model.
- We score accuracy, speed and cost per minute, then choose. Cost is measured here and reported in OMR; I will not quote prices from memory.
- **Gate:** if no engine handles mixed speech acceptably, we stop and rethink before building anything.

### Phase 1: working app on your phone (about 1 week)
- Expo project, sign-in, one screen: large record button, sound-level indicator, raw text, polished text.
- Edge Functions `transcribe` and `polish`; automatic copy to clipboard; share button.
- Tap to start, tap to stop, plus auto-stop after a few seconds of silence. Simple volume-based detection first, because it has no extra dependencies; a proper voice-detection model only if this proves unreliable.
- First TestFlight build installed on your iPhone.

### Phase 2: make it yours (about 1 week)
- Styles: Clean-up only, Professional email, Short message, Formal letter or report, Formal Arabic, Translate (Arabic to English and back).
- Personal dictionary screen; searchable history; re-polish an old dictation in another style.
- Right-to-left layout for Arabic text; error handling for poor signal (keep the recording and retry, never lose a dictation).

### Phase 3: live text while speaking (1 to 2 weeks, optional)
- Stream audio to the engine's real-time service using a short-lived token issued by an Edge Function.
- Needs a custom development build and a raw-audio streaming library; this is why it is not in Phase 1.

### Phase 4: speed of access (optional, decide after a month of real use)
- Start dictation from the Action Button, Lock Screen or a Shortcut.
- System-wide keyboard. This requires native Swift and a workaround, because iOS keyboards cannot record audio directly. Only worth it if copy-and-paste proves too slow in daily use.

## 6. Files to be created

```
voice-polish/
  app/                      screens: index (dictate), history, settings, sign-in
  components/               RecordButton, LevelMeter, TranscriptCard, StylePicker
  lib/                      supabase.ts, recorder.ts, api.ts, silence.ts
  supabase/functions/       transcribe/index.ts, polish/index.ts, _shared/prompts.ts
  supabase/migrations/      dictations, dictionary_terms, styles (+ row-level security)
  eval/                     Phase 0 test script, clips, reference texts, results table
  app.json, eas.json        microphone permission text, build profiles
```

Library APIs (Expo audio, Supabase, Anthropic SDK) will be checked against current documentation at the start of each phase rather than written from memory.

## 7. What I need from you

| Item | When |
|---|---|
| A private GitHub repository attached to this session (this workspace is temporary and has no repository yet) | Before Phase 0 |
| 20 test recordings with the correct text for each | Phase 0 |
| API keys for the candidate engines and Anthropic, entered through the secure form, never in chat | Phase 0 |
| A free Expo account, and approval to create a Supabase project | Phase 1 |
| Your list of dictionary terms and the styles you actually use | Phase 2 |

## 8. Risks

| Risk | Mitigation |
|---|---|
| Mixed Arabic and English accuracy is poor | Phase 0 gate; dictionary hints; fall back to "choose language before speaking" |
| AI changes the meaning or a figure | Raw text always visible; strict prompt; test set includes numbers and units |
| TestFlight builds expire after 90 days | Scheduled rebuild through EAS |
| Running cost creeps up | Measured in Phase 0; monthly cap set at the provider; recording length limit |
| Confidential work content sent to cloud providers | Audio deleted after transcription; choose providers with no-retention terms; confirm against Muscat Bay IT policy before dictating sensitive material |

## 9. How we will verify

- **Phase 0:** results table for all 20 clips per engine: errors, seconds to result, cost per minute.
- **Each phase:** type-check and unit tests for prompts and silence detection run here; Edge Functions tested with the recorded clips; app flow checked in the web preview.
- **On your iPhone (only you can do this):** dictate the same 20 scripts through the TestFlight build. Targets: raw text within about 2 seconds of stopping for a 30-second dictation; no changed numbers or names; polished text needs no manual correction in at least 8 of 10 everyday dictations.
- **After two weeks of daily use:** review history for recurring errors and add them to the dictionary or prompts before starting Phase 3.
