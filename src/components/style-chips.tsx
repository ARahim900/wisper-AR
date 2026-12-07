// The row of writing styles. Tap one to choose how Claude writes the
// result. The list comes from lib/prompts.ts, so a style added there
// appears here by itself.

import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { STYLES, type StyleId } from "@lib/prompts";

import { colors, radius, space, type } from "@/theme";

// Shorter names than the full labels, to fit a chip.
const SHORT: Record<StyleId, string> = {
  clean: "Clean-up",
  email: "Email",
  message: "Message",
  formal: "Formal",
  arabic_formal: "Formal Arabic",
  translate_en: "To English",
  translate_ar: "To Arabic",
};

type Props = { value: StyleId; onChange: (style: StyleId) => void; disabled?: boolean };

export function StyleChips({ value, onChange, disabled = false }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.row}
    >
      {(Object.keys(STYLES) as StyleId[]).map((id) => {
        const selected = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={STYLES[id].label}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(id)}
            style={[styles.chip, selected && styles.selected, disabled && styles.dim]}
          >
            <Text style={[type.caption, selected ? styles.selectedText : styles.text]}>{SHORT[id]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Lets the row scroll to the screen edges past the page padding.
  bleed: { marginHorizontal: -space.md, flexGrow: 0 },
  row: { gap: 8, paddingHorizontal: space.md },
  chip: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: colors.silver, borderColor: colors.silver },
  selectedText: { color: colors.ink, fontWeight: "600" },
  text: { color: colors.text },
  dim: { opacity: 0.45 },
});
