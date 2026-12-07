// A two-or-three way switch drawn as one pill with a lighter thumb.

import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, type } from "@/theme";

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

export function Segmented<T extends string>({ options, value, onChange, disabled = false }: Props<T>) {
  return (
    <View style={[styles.track, disabled && styles.dim]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[type.body, selected ? styles.selectedText : styles.text]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: radius.pill,
    padding: 3,
  },
  option: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  selected: { backgroundColor: colors.silver },
  selectedText: { color: colors.ink, fontWeight: "600" },
  text: { color: colors.textSoft },
  dim: { opacity: 0.45 },
});
