// The app's button: a full pill, 44 points high. "primary" is the one
// blue action on a screen; "quiet" is an outlined secondary action;
// "text" is a plain link.

import { Pressable, StyleSheet, Text } from "react-native";

import { colors, radius, type } from "@/theme";

type Props = {
  label: string;
  onPress: () => void;
  kind?: "primary" | "quiet" | "text";
  disabled?: boolean;
};

export function PillButton({ label, onPress, kind = "primary", disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.base, styles[kind], (pressed || disabled) && styles.dim]}
    >
      <Text style={[type.body, kind === "text" && styles.link]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: 21,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: colors.action },
  quiet: { borderWidth: 1, borderColor: colors.edge },
  text: { paddingHorizontal: 6 },
  link: { color: colors.link },
  dim: { opacity: 0.45 },
});
