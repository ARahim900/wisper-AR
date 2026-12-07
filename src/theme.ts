// One place for every colour, size and text style in the app.
// Values follow the Apple design guide in docs/DESIGN.md: a black stage,
// charcoal cards with large curved corners, one blue for actions, and no
// drop shadows. Screens import from here and never hard-code a colour.

import { StyleSheet, type TextStyle } from "react-native";

export const colors = {
  stage: "#000000", // screen background
  card: "#1d1d1f", // raised surface
  panel: "#161617", // quieter surface, inputs
  glass: "rgba(18, 18, 18, 0.8)", // floating bar
  edge: "#333336", // hairlines on dark
  text: "#f5f5f7", // primary text
  textSoft: "#86868b", // supporting text
  textFaint: "#6e6e73", // labels and metadata
  action: "#0071e3", // filled buttons only
  link: "#2997ff", // text links on dark
  silver: "#e8e8ed", // selected chips, stop control
  ink: "#1d1d1f", // text on light controls
} as const;

export const space = { xs: 6, sm: 12, md: 20, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { card: 28, field: 14, pill: 980 } as const;

export const hairline = StyleSheet.hairlineWidth;

// Text styles. Letter spacing is used on interface labels only. Dictated
// text can be Arabic, where changed spacing breaks the joined letters,
// so "dictation" has none and a taller line.
export const type = {
  title: { fontSize: 28, lineHeight: 32, fontWeight: "600", letterSpacing: -0.2, color: colors.text },
  heading: { fontSize: 21, lineHeight: 25, fontWeight: "600", letterSpacing: 0.2, color: colors.text },
  body: { fontSize: 17, lineHeight: 22, fontWeight: "400", letterSpacing: -0.37, color: colors.text },
  bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: "600", letterSpacing: -0.37, color: colors.text },
  caption: { fontSize: 14, lineHeight: 19, fontWeight: "400", letterSpacing: -0.22, color: colors.textSoft },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.4, color: colors.textFaint },
  dictation: { fontSize: 19, lineHeight: 29, fontWeight: "400", color: colors.text },
  dictationSmall: { fontSize: 16, lineHeight: 25, fontWeight: "400", color: colors.textSoft },
} as const satisfies Record<string, TextStyle>;
