import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { flags } from "../dev/flags";
import { useTheme } from "../theme";

export default function Layout() {
  const { palette } = useTheme();
  const desk = { backgroundColor: palette.paperDesk };

  return (
    <SafeAreaView style={[{ flex: 1 }, desk]}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: desk }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={flags.devScreens}>
          <Stack.Screen name="galeria" />
          <Stack.Screen name="motor" />
        </Stack.Protected>
      </Stack>
    </SafeAreaView>
  );
}
