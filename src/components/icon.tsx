// Icons. On the iPhone these are Apple's own SF Symbols. A browser has
// no SF Symbols, so the design preview shows a simple stand-in instead.

import { SymbolView, type SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { Text, View, type ColorValue } from "react-native";

import { colors } from "@/theme";

type Props = { name: SFSymbol; size?: number; color?: ColorValue; standIn?: ReactNode };

export function Icon({ name, size = 20, color = colors.text, standIn = "•" }: Props) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      weight="medium"
      fallback={
        typeof standIn === "string" ? (
          <Text style={{ fontSize: size * 0.85, lineHeight: size, color, fontWeight: "600" }}>{standIn}</Text>
        ) : (
          standIn
        )
      }
    />
  );
}

// A microphone drawn from plain shapes, for the browser preview only.
export function MicStandIn({ color = colors.text }: { color?: ColorValue }) {
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: 12, height: 20, borderRadius: 6, backgroundColor: color }} />
      <View
        style={{
          width: 22,
          height: 12,
          marginTop: -7,
          borderWidth: 2.5,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: 11,
          borderBottomRightRadius: 11,
        }}
      />
      <View style={{ width: 2.5, height: 5, backgroundColor: color }} />
    </View>
  );
}
