# Revised plan: on-device transcription, Claude polish, nothing stored

## 1. Context

The first plan sent audio to a cloud speech engine and kept text history in Supabase. You have now asked for three changes, and they make the app simpler:

| Decision | Your answer | Effect |
|---|---|---|
| Transcription | On the iPhone, using Apple's built-in speech recognition | No ElevenLabs, OpenAI or Deepgram. Voice never leaves the phone and is never written to a file |
| Enhancement | Claude, with your own API key | The only cloud call. Text only |
| Storage | Keep nothing | No history, no database, no server, no sign-in |
| API key | On the iPhone | Stored in the encrypted Keychain. Supabase is removed from the project |
| Repository | `ARahim900/wisper-AR`, branch `MBdash` | Work is pushed there from now on |

Unchanged from before: Arabic and English mixed, in-app first (copy or share), only you as the user, Expo with TypeScript.

## 2. Three things you should know before approving

1. **This is Apple's Speech framework, not Apple Intelligence.** It is the same technology as the keyboard microphone. Apps can require it to run on-device.
2. **Arabic on-device is not confirmed for your iPhone.** Apple publishes no list of supported languages. Developer reports are mixed: working on some iOS versions, failing to download on others. It has to be checked on your own phone. This is the first gate.
3. **Apple listens in one language per dictation.** It cannot switch inside a sentence. The app will have an Arabic / English button. In Arabic mode, English terms ("blower", "BTU meter") may come out wrong or in Arabic letters, and the Claude step, helped by your dictionary, has to repair them. Whether that repair is good enough is the second gate.

A benefit you did not ask for: Apple's recogniser returns words as you speak, so live text is now in version 1, not Phase 3.

## 3. How it works

```
iPhone app (Expo development build)
  1. Microphone -> Apple speech recognition, on-device only -> live text on screen
     (language button: Arabic or English; dictionary terms passed as hints)
  2. Stop -> raw text -> Claude API (your key, from the Keychain) -> polished text, streamed
  3. Polished text copied to the clipboard; share button
  4. Next dictation replaces it. Nothing is written to disk.
```

| Item | Where it goes | Kept? |
|---|---|---|
| Your voice | Stays in the phone's memory during recognition | No |
| Raw and polished text | Sent to Anthropic for polishing; shown on screen | Not by the app. Anthropic's own API retention terms apply; check them against Muscat Bay IT policy before dictating confidential material |
| API key | iPhone Keychain | Yes, until you remove it |
| Settings and dictionary | On the phone | Yes (these are preferences, not dictations) |

On-device is enforced, not assumed: if the phone cannot recognise on-device, the app shows an error. It never falls back to sending audio to Apple's servers.

## 4. Stack

| Layer | Choice | Why |
|---|---|---|
| App | Expo (React Native) + TypeScript, NativeWind | Your existing skills |
| Speech | `expo-speech-recognition` | Wraps Apple's recogniser. Checked in its documentation: on-device-only option, live partial results, dictionary hints, audio not saved by default |
| Polish | Anthropic TypeScript SDK, streamed, `claude-haiku-5-5` (Sonnet 5.5 as an option for heavier rewrites) | One call, fast |
| Key storage | `expo-secure-store` | iOS Keychain |
| Build | EAS Build to TestFlight | No Mac needed. A development build is required because the speech library is native; Expo Go cannot run it |
| Backend | None | Nothing to host, secure or pay for |

## 5. Phases

### Phase 0: two gates (about 30 minutes of your time, no recordings)

**Gate A: does your iPhone do Arabic on-device?**
1. Settings > General > Keyboard: add the Arabic keyboard and switch on Dictation.
2. Leave the phone on Wi-Fi for a few minutes so the language can download.
3. Switch on Airplane Mode. This proves the recognition is on-device.
4. Open Notes, choose the Arabic keyboard, tap the microphone and read clips 06 to 18 from `eval/RECORDING-GUIDE.md`. Use the English keyboard for clips 01 to 05.
5. Paste the text into this chat, with the clip numbers.

If Arabic dictation does not work in Airplane Mode, on-device Arabic is not available on your phone and we stop to decide (section 8).

**Gate B: can Claude repair it?**
- I score your pasted text against the scripts with the scorer already built (`eval/src/score.ts`).
- I run it through the polish test (`eval/src/polish-eval.ts`) and check that English terms are restored and no figure has changed. This needs your Claude API key through the secure form.
- Keyboard dictation is a close stand-in for what the app will use, not identical. The app build in Phase 1 is the final proof.

### Phase 1: working app on your phone (about 1 week)
- Dictate screen: large button, Arabic / English switch, live text, polished text, copy and share.
- Settings screen: API key (Keychain), default language, default style, and a diagnostics line showing whether Arabic and English are installed on-device.
- Auto-stop after a few seconds of silence, plus tap to stop.
- First TestFlight build.

### Phase 2: make it yours (about 1 week)
- Styles: Clean-up, Professional email, Short message, Formal letter, Formal Arabic, Translate.
- Dictionary screen; terms go to both Apple (as hints) and Claude.
- Right-to-left layout; clear error messages for no signal or a rejected key. The raw text stays on screen so a failed polish can be retried without speaking again.

### Phase 3 (optional, after a month of use)
- Start from the Action Button or a Shortcut.
- System-wide keyboard. Still native Swift and still the largest piece of work.

## 6. What happens to the code already built

| Item | Action |
|---|---|
| Polish prompt (`supabase/functions/_shared/prompts.ts`) | Move to `lib/prompts.ts`; the `supabase` folder is deleted |
| Scorer and its 22 tests (`eval/src/score.ts`, `normalise.ts`) | Keep; reused for Gate B |
| Polish test (`eval/src/polish-eval.ts`) | Keep; add an option to read your pasted text |
| The 20 scripts (`eval/clips/manifest.json`) | Keep; the guide is rewritten for dictating into Notes, not recording |
| Cloud speech adapters and audio handling (`eval/src/engines.ts`, `transcribe-eval.ts`) | Remove. Replaced by a small `score-text.ts` that scores pasted text |
| `docs/PLAN.md`, `README.md` | Updated to this plan |

New files in Phase 1:

```
app/            index.tsx (dictate), settings.tsx
components/     RecordButton, LanguageSwitch, TranscriptCard, StylePicker
lib/            prompts.ts, speech.ts, polish.ts, keychain.ts, settings.ts
app.json        speech + microphone permission text, speech plugin
eas.json        development and TestFlight build profiles
```

## 7. First actions after approval

1. Attach `ARahim900/wisper-AR` to this session, initialise git in the project folder, commit, and push to branch `MBdash`. If the repository is empty there is no base branch, so no pull request is opened for the first push.
2. Apply the changes in section 6 and rewrite the guide for Gate A. Push.
3. Wait for your Gate A text. No app code until both gates pass.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Arabic is not available on-device on your iPhone | Gate A finds this in minutes. Options then: allow Apple's online recognition (audio goes to Apple, still not stored by the app), or return to a cloud engine. Your decision at that point |
| English terms inside Arabic speech are badly recognised | Gate B. Dictionary hints, Claude repair, and the habit of switching to English mode for English-heavy dictations |
| Claude changes a figure | Strict prompt already written and tested for structure; raw text is always shown beside the polished text |
| API key on the phone | Dedicated key, low monthly spend limit set in the Anthropic Console, never in the repository or the build |
| TestFlight builds expire after 90 days | Scheduled rebuild through EAS |

Running cost is Claude tokens only. On the published Haiku 5.5 price table (dated 2026-11-03) I expect well under OMR 0.001 per dictation. That is an estimate; Gate B measures it.

## 9. What I need from you

| Item | When |
|---|---|
| Gate A text pasted into chat | Now |
| A Claude API key, through the secure form | Gate B |
| A free Expo account | Phase 1 |
| Your iPhone model and iOS version | With the Gate A text |

## 10. Verification

- **Now:** `npm test` and `npm run typecheck` in `eval` still pass after the restructure; `score-text` produces a report from sample pasted text.
- **Gate A:** Arabic dictation works in Airplane Mode on your phone.
- **Gate B:** report shows word error rate per clip, figures kept, English terms restored after polish, seconds and cost per dictation.
- **Phase 1 on your iPhone:** in Airplane Mode the live text still appears (proves on-device) and the polish fails with a clear message; with signal, polished text arrives and is on the clipboard; after closing and reopening the app, no dictation text remains.
