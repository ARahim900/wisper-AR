// Shows dictated or polished text. Arabic-leading text is laid out right
// to left, English-leading text left to right. The text can be selected
// and copied by hand.

import { StyleSheet, Text } from "react-native";

import { startsRightToLeft } from "@lib/live-text";

import { colors, type } from "@/theme";

type Props = { text: string; size?: "large" | "small"; faded?: boolean };

export function DictatedText({ text, size = "large", faded = false }: Props) {
  const rightToLeft = startsRightToLeft(text);
  return (
    <Text
      selectable
      style={[
        size === "large" ? type.dictation : type.dictationSmall,
        rightToLeft ? styles.rtl : styles.ltr,
        faded && styles.faded,
      ]}
    >
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  rtl: { writingDirection: "rtl", textAlign: "right" },
  ltr: { writingDirection: "ltr", textAlign: "left" },
  faded: { color: colors.textSoft },
});
