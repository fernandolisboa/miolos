import { installPlatform } from "@miolos/play/platform";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { flags } from "../dev/flags";
import { nativePlatform } from "../platform/native-platform";
import { useTheme } from "../theme";
import { UpdateScreen } from "../update/update-screen";
import { useUpdateRequired } from "../update/update-status";

installPlatform(nativePlatform);

export default function Layout() {
  const { palette, scheme } = useTheme();
  const updateRequired = useUpdateRequired();
  const desk = { backgroundColor: palette.paperDesk };

  return (
    <GestureHandlerRootView>
      <SafeAreaView style={[{ flex: 1 }, desk]}>
        {updateRequired ? (
          <UpdateScreen />
        ) : (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: desk,
              // On iOS the screen decides this and React Native's StatusBar is ignored.
              statusBarStyle: scheme === "dark" ? "light" : "dark",
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Protected guard={flags.devScreens}>
              <Stack.Screen name="galeria" />
              <Stack.Screen name="motor" />
              <Stack.Screen name="atualizar" />
              <Stack.Screen name="partida" />
            </Stack.Protected>
          </Stack>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
