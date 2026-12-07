// A raised surface: charcoal on the black stage, large curved corners,
// no shadow. An optional small label sits at the top.

import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

type Props = { label?: string; trailing?: string; children: ReactNode };

export function Card({ label, trailing, children }: Props) {
  return (
    <View style={styles.card}>
      {label ? (
        <View style={styles.header}>
          <Text style={type.label}>{label.toUpperCase()}</Text>
          {trailing ? <Text style={[type.label, styles.trailing]}>{trailing}</Text> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderCurve: "continuous",
    padding: space.lg,
    gap: space.sm,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  trailing: { fontVariant: ["tabular-nums"] },
});
