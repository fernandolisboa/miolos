import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { flags } from "../dev/flags";
import { startPlatform } from "../platform/start-platform";
import { useTheme } from "../theme";
import { UpdateScreen } from "../update/update-screen";
import { useUpdateRequired } from "../update/update-status";

startPlatform();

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
              // iOS 26 goes back from anywhere by default, and a stray swipe ends the game.
              fullScreenGestureEnabled: false,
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
