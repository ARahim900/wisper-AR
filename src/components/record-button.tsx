// The one large control. Blue with a microphone when ready; a light
// circle with a stop square while listening, with a ring that follows
// your voice; a spinner while the text is being prepared.

import { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Pressable, StyleSheet, View } from "react-native";

import { Icon, MicStandIn } from "@/components/icon";
import { colors } from "@/theme";

type Props = {
  mode: "ready" | "listening" | "busy";
  level: number; // 0 to 1
  onPress: () => void;
};

const SIZE = 76;

export function RecordButton({ mode, level, onPress }: Props) {
  const [ring] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.timing(ring, {
      toValue: mode === "listening" ? 1.08 + level * 0.3 : 1,
      duration: 120,
      useNativeDriver: true,
    }).start();
  }, [ring, mode, level]);

  return (
    <View style={styles.frame}>
      {mode === "listening" ? <Animated.View style={[styles.ring, { transform: [{ scale: ring }] }]} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={mode === "listening" ? "Stop dictating" : mode === "busy" ? "Working" : "Start dictating"}
        disabled={mode === "busy"}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          mode === "ready" && styles.ready,
          mode === "listening" && styles.listening,
          mode === "busy" && styles.busy,
          pressed && styles.pressed,
        ]}
      >
        {mode === "ready" ? <Icon name="mic.fill" size={30} standIn={<MicStandIn />} /> : null}
        {mode === "listening" ? <View style={styles.stop} /> : null}
        {mode === "busy" ? <ActivityIndicator color={colors.text} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // The frame is larger than the button so the voice ring has room.
  frame: { width: SIZE + 32, height: SIZE + 32, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: "rgba(232, 232, 237, 0.18)",
  },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center" },
  ready: { backgroundColor: colors.action },
  listening: { backgroundColor: colors.silver },
  busy: { backgroundColor: colors.card },
  pressed: { opacity: 0.8 },
  stop: { width: 24, height: 24, borderRadius: 6, borderCurve: "continuous", backgroundColor: colors.ink },
});
