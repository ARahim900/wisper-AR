// The dictation screen: choose a mode and a style, tap the microphone,
// speak, then copy or share the polished text.

import * as Clipboard from "expo-clipboard";
import { Link, Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatSeconds } from "@lib/live-text";
import { STYLES, type StyleId } from "@lib/prompts";

import { Card } from "@/components/card";
import { DictatedText } from "@/components/dictated-text";
import { Icon } from "@/components/icon";
import { PillButton } from "@/components/pill-button";
import { RecordButton } from "@/components/record-button";
import { Segmented } from "@/components/segmented";
import { StyleChips } from "@/components/style-chips";
import { useDictation, type Dictation } from "@/hooks/use-dictation";
import { useSettings } from "@/hooks/use-settings";
import { colors, hairline, space, type } from "@/theme";

const MODES = [
  { value: "accurate" as const, label: "Accurate" },
  { value: "private" as const, label: "Private" },
];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Whole seconds since listening began, refreshed twice a second.
function useElapsed(since: number | null): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (since === null) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [since]);
  return since === null ? 0 : Math.max(0, Math.floor((now - since) / 1000));
}

function modeNote(mode: "accurate" | "private", hasElevenKey: boolean): string {
  if (mode === "private") {
    return "Your voice stays on this iPhone. Mixed Arabic and English is less accurate. Only the text goes to Claude.";
  }
  if (!hasElevenKey) return "Accurate mode needs an ElevenLabs key. Add it in Settings.";
  return "Best for mixed Arabic and English. Your voice goes to ElevenLabs to be written down, then the recording is deleted.";
}

export default function DictateScreen() {
  const insets = useSafeAreaInsets();
  const { preferences, ready, update, hasKey } = useSettings();
  const { state, start, stop, repolish, clear } = useDictation();
  const [copied, setCopied] = useState(false);
  const [autoCopied, setAutoCopied] = useState(false);
  const lastAutoCopy = useRef("");
  const { start: startParam } = useLocalSearchParams<{ start?: string }>();
  const elapsed = useElapsed(state.phase === "listening" ? state.listeningSince : null);

  const busy = state.phase === "transcribing" || state.phase === "polishing";
  const locked = state.phase === "listening" || busy;
  const result = state.polished || state.transcript;

  function chooseStyle(style: StyleId) {
    update({ style });
    if (state.phase === "done" && hasKey.claude) repolish(style);
  }

  // Opened through wisperar://dictate: start listening straight away, once
  // the saved choices (mode, style) are loaded.
  const canStart = state.phase === "idle" || state.phase === "done";
  useEffect(() => {
    if (!startParam || !ready || !canStart) return;
    router.setParams({ start: undefined });
    // Started on the next tick, and deliberately not cancelled when the
    // cleared link re-runs this effect.
    setTimeout(() => void start(), 0);
  }, [startParam, ready, canStart, start]);

  // Copy the finished text automatically, so you can switch back to
  // WhatsApp (or any app) and paste.
  useEffect(() => {
    if (!preferences.autoCopy || state.phase !== "done" || !result || lastAutoCopy.current === result) return;
    lastAutoCopy.current = result;
    let live = true;
    Clipboard.setStringAsync(result).then(() => {
      if (live) setAutoCopied(true);
    });
    return () => {
      live = false;
    };
  }, [preferences.autoCopy, state.phase, result]);
  if (autoCopied && state.phase !== "done") setAutoCopied(false);

  async function copy() {
    await Clipboard.setStringAsync(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/settings" asChild>
              <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={12} style={styles.headerButton}>
                <Icon name="gearshape" size={22} standIn="⚙" />
              </Pressable>
            </Link>
          ),
        }}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 200 }]}
      >
        <View style={styles.group}>
          <Segmented options={MODES} value={preferences.mode} onChange={(mode) => update({ mode })} disabled={locked} />
          <Text style={type.caption}>{modeNote(preferences.mode, hasKey.elevenlabs)}</Text>
        </View>

        <StyleChips value={preferences.style} onChange={chooseStyle} disabled={locked} />

        {state.notice ? (
          <View style={styles.notice}>
            <Text selectable style={[type.caption, styles.noticeText]}>
              {state.notice}
            </Text>
          </View>
        ) : null}

        <MainCard state={state} elapsed={elapsed} />

        {autoCopied && state.phase === "done" ? (
          <Text style={type.caption}>Copied. Tap ◀ at the top left to go back to your app, then paste.</Text>
        ) : null}

        {state.phase === "done" && result ? (
          <View style={styles.actions}>
            <PillButton label={copied ? "Copied" : "Copy"} onPress={copy} />
            <PillButton label="Share" kind="quiet" onPress={() => void Share.share({ message: result })} />
            <View style={styles.spacer} />
            <PillButton label="Clear" kind="text" onPress={clear} />
          </View>
        ) : null}

        {state.transcript && (state.polished || state.phase === "polishing") ? (
          <Card label="As heard" trailing={state.source === "elevenlabs" ? "ElevenLabs" : "iPhone"}>
            <DictatedText text={state.transcript} size="small" />
          </Card>
        ) : null}

        {state.timings.transcript !== null ? <Speed state={state} /> : null}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + space.sm }]}>
        <View style={styles.barRow}>
          <View style={styles.barSide}>
            {state.phase === "listening" ? <PillButton label="Discard" kind="text" onPress={clear} /> : null}
            {busy ? <PillButton label="Cancel" kind="text" onPress={clear} /> : null}
          </View>
          <RecordButton
            mode={state.phase === "listening" ? "listening" : busy ? "busy" : "ready"}
            level={state.level}
            onPress={state.phase === "listening" ? stop : start}
          />
          <View style={styles.barSide} />
        </View>
        <Text style={type.caption}>
          {state.phase === "listening"
            ? "Tap to finish"
            : state.phase === "transcribing"
              ? "Writing it down"
              : state.phase === "polishing"
                ? "Polishing"
                : "Tap to speak"}
        </Text>
      </View>
    </View>
  );
}

// The large card. What it shows depends on the step.
function MainCard({ state, elapsed }: { state: Dictation; elapsed: number }) {
  if (state.phase === "listening") {
    return (
      <Card label="Listening" trailing={clock(elapsed)}>
        {state.liveText ? (
          <DictatedText text={state.liveText} />
        ) : (
          <Text style={[type.dictation, styles.hint]}>Speak now. Words appear here as you talk.</Text>
        )}
      </Card>
    );
  }
  if (state.phase === "transcribing") {
    return (
      <Card label="Writing it down">
        <DictatedText text={state.liveText || "…"} faded />
      </Card>
    );
  }
  if (state.phase === "polishing" || state.polished) {
    const style = state.polishedStyle ? STYLES[state.polishedStyle].label : "Polished";
    return (
      <Card label={style} trailing={state.phase === "polishing" ? "Polishing" : undefined}>
        {state.polished ? <DictatedText text={state.polished} /> : <DictatedText text={state.transcript} faded />}
      </Card>
    );
  }
  if (state.transcript) {
    return (
      <Card label="As heard" trailing={state.source === "elevenlabs" ? "ElevenLabs" : "iPhone"}>
        <DictatedText text={state.transcript} />
      </Card>
    );
  }
  return (
    <Card>
      <Text style={type.heading}>Speak. Send.</Text>
      <Text style={[type.body, styles.hint]}>
        Tap the microphone and talk in Arabic, English or both. Your words are written down, tidied in the style you
        chose, and ready to copy.
      </Text>
    </Card>
  );
}

// How fast the last dictation was. Counted from the tap on stop, so the
// speed targets can be checked on the phone.
function Speed({ state }: { state: Dictation }) {
  const { timings } = state;
  const spoken = timings.spoken === null ? "" : `You spoke for ${clock(Math.round(timings.spoken / 1000))}. `;
  return (
    <View style={styles.group}>
      <View style={styles.speedRow}>
        <Stat label="Transcript" value={formatSeconds(timings.transcript)} />
        <Stat label="First words" value={formatSeconds(timings.firstWords)} />
        <Stat label="Finished" value={formatSeconds(timings.finished)} />
      </View>
      <Text style={[type.caption, styles.faint]}>{spoken}Times count from your tap on stop.</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[type.bodyStrong, styles.number]}>{value}</Text>
      <Text style={type.label}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.stage },
  content: { padding: space.md, gap: space.md },
  group: { gap: space.sm },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  notice: {
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: 18,
    borderCurve: "continuous",
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
  noticeText: { color: colors.text },
  hint: { color: colors.textSoft },
  faint: { color: colors.textFaint },
  actions: { flexDirection: "row", alignItems: "center", gap: space.sm },
  spacer: { flex: 1 },
  speedRow: {
    flexDirection: "row",
    borderTopWidth: hairline,
    borderBottomWidth: hairline,
    borderColor: colors.edge,
    paddingVertical: space.sm,
  },
  stat: { flex: 1, gap: 2 },
  number: { fontVariant: ["tabular-nums"] },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingTop: 2,
    backgroundColor: colors.glass,
    borderTopWidth: hairline,
    borderTopColor: colors.edge,
  },
  barRow: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", paddingHorizontal: space.md },
  barSide: { flex: 1, alignItems: "flex-start" },
});
