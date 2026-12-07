// Settings: the two API keys, the live preview language, your dictionary
// of terms, what this iPhone can do, and what leaves the phone.

import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { Card } from "@/components/card";
import { PillButton } from "@/components/pill-button";
import { Segmented } from "@/components/segmented";
import { useSettings } from "@/hooks/use-settings";
import { getDiagnostics } from "@/services/speech";
import type { Diagnostics, KeyName } from "@/services/types";
import { colors, hairline, radius, space, type } from "@/theme";

const LANGUAGES = [
  { value: "ar" as const, label: "Arabic" },
  { value: "en" as const, label: "English" },
];

export default function SettingsScreen() {
  const { preferences, update } = useSettings();
  const [terms, setTerms] = useState(() => preferences.dictionary.join("\n"));
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);

  useEffect(() => {
    getDiagnostics().then(setDiagnostics);
  }, []);

  const cleanedTerms = terms
    .split("\n")
    .map((term) => term.trim())
    .filter((term) => term.length > 0);
  const termsChanged = cleanedTerms.join("\n") !== preferences.dictionary.join("\n");

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <KeyCard
        name="claude"
        title="Claude key"
        note="Polishes your text. Create a key in the Claude Console under API keys."
      />
      <KeyCard
        name="elevenlabs"
        title="ElevenLabs key"
        note="Writes down mixed Arabic and English in Accurate mode. Create a key in your ElevenLabs account under API keys."
      />

      <Card label="Live preview language">
        <Segmented options={LANGUAGES} value={preferences.language} onChange={(language) => update({ language })} />
        <Text style={type.caption}>
          The words you see while speaking come from the iPhone, which listens in one language at a time. Choose the
          one you mostly speak. In Accurate mode the final text comes from ElevenLabs and handles both.
        </Text>
      </Card>

      <Card label="Use from any app">
        <View style={styles.switchRow}>
          <Text style={[type.body, styles.switchLabel]}>Copy the text when it is ready</Text>
          <Switch
            value={preferences.autoCopy}
            onValueChange={(autoCopy) => update({ autoCopy })}
            trackColor={{ true: colors.action, false: colors.edge }}
          />
        </View>
        <Text style={type.caption}>Set up the Action Button once, then dictate from WhatsApp or any app:</Text>
        <Text style={type.caption}>
          1. Open the Shortcuts app, tap +, add the action Open URLs, type wisperar://dictate, and name the shortcut
          Wisper.
        </Text>
        <Text style={type.caption}>2. Open Settings, Action Button, choose Shortcut, then Wisper.</Text>
        <Text style={type.caption}>
          3. In any app, press the Action Button, speak, tap stop. The text is copied: tap ◀ at the top left to go
          back, then paste.
        </Text>
        <Text style={type.caption}>
          No Action Button? Use Back Tap instead: Settings, Accessibility, Touch, Back Tap, Double Tap, Wisper.
        </Text>
      </Card>

      <Card label="Dictionary">
        <Text style={type.caption}>
          Terms you use often, one per line. They help the iPhone hear them and tell Claude how to spell them.
        </Text>
        <TextInput
          multiline
          value={terms}
          onChangeText={setTerms}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="One term per line"
          placeholderTextColor={colors.textFaint}
          style={[styles.field, styles.tall]}
        />
        <View style={styles.row}>
          <PillButton label="Save terms" disabled={!termsChanged} onPress={() => update({ dictionary: cleanedTerms })} />
        </View>
      </Card>

      <Card label="This iPhone">
        <Fact label="Recognition without a connection" value={yesNo(diagnostics?.onDevice)} />
        <Fact label="Audio capture for Accurate mode" value={yesNo(diagnostics?.canKeepAudio)} />
        <Fact label="Arabic on this iPhone" value={installed(diagnostics, "arabic")} />
        <Fact label="English on this iPhone" value={installed(diagnostics, "english")} last />
      </Card>

      <Card label="Privacy">
        <Text style={type.body}>The app keeps no recordings and no history.</Text>
        <Text style={type.caption}>
          Accurate mode: while you dictate, your voice is held in one temporary file. It is sent to ElevenLabs when you
          stop, then deleted from the iPhone. If the app is closed mid-dictation, the file is deleted the next time it
          opens. ElevenLabs handles the audio under its own policy.
        </Text>
        <Text style={type.caption}>Private mode: your voice never leaves the iPhone and no audio file is written.</Text>
        <Text style={type.caption}>
          Both modes: only the text goes to Claude for polishing. Your keys stay in the iPhone Keychain.
        </Text>
      </Card>
    </ScrollView>
  );
}

function KeyCard({ name, title, note }: { name: KeyName; title: string; note: string }) {
  const { hasKey, setKey, clearKey } = useSettings();
  const [value, setValue] = useState("");
  const saved = hasKey[name];

  async function save() {
    await setKey(name, value);
    setValue("");
  }

  return (
    <Card label={title} trailing={saved ? "Saved" : "Not added"}>
      <Text style={type.caption}>{note}</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={saved ? "Paste a new key to replace it" : "Paste the key"}
        placeholderTextColor={colors.textFaint}
        style={styles.field}
      />
      <View style={styles.row}>
        <PillButton label="Save" disabled={value.trim().length === 0} onPress={save} />
        {saved ? <PillButton label="Remove" kind="text" onPress={() => void clearKey(name)} /> : null}
      </View>
    </Card>
  );
}

function Fact({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.fact, !last && styles.factLine]}>
      <Text style={[type.body, styles.factLabel]}>{label}</Text>
      <Text selectable style={[type.body, styles.factValue]}>
        {value}
      </Text>
    </View>
  );
}

const yesNo = (value: boolean | undefined) => (value === undefined ? "Checking" : value ? "Yes" : "No");

function installed(diagnostics: Diagnostics | null, language: "arabic" | "english"): string {
  if (!diagnostics) return "Checking";
  return diagnostics[language] ?? "Not installed";
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  switchLabel: { flex: 1 },
  content: { padding: space.md, gap: space.md, paddingBottom: space.xxl },
  field: {
    ...type.body,
    letterSpacing: 0,
    minHeight: 48,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: radius.field,
    borderCurve: "continuous",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tall: { minHeight: 160, textAlignVertical: "top" },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: space.sm, paddingVertical: 10 },
  factLine: { borderBottomWidth: hairline, borderBottomColor: colors.edge },
  factLabel: { flex: 1 },
  factValue: { color: colors.textSoft },
});
