// The frame around every screen: dark theme, navigation bar, settings.

import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { SettingsProvider } from "@/hooks/use-settings";
import { colors } from "@/theme";

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.stage,
    card: colors.stage,
    text: colors.text,
    border: colors.stage,
    primary: colors.link,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <SettingsProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.stage },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: "600" },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.stage },
          }}
        >
          <Stack.Screen name="index" options={{ title: "Wisper AR" }} />
          <Stack.Screen name="settings" options={{ title: "Settings", headerBackTitle: "Back" }} />
        </Stack>
      </SettingsProvider>
    </ThemeProvider>
  );
}
