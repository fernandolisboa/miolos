import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export type Feel = "tick" | "wrong" | "won";

// These view haptics need no VIBRATE permission; the other calls vibrate.
const android = {
  tick: Haptics.AndroidHaptics.Clock_Tick,
  wrong: Haptics.AndroidHaptics.Long_Press,
  won: Haptics.AndroidHaptics.Long_Press,
};

const ios = {
  tick: () => Haptics.selectionAsync(),
  wrong: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  won: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

export function feel(kind: Feel): void {
  const buzz =
    Platform.OS === "android"
      ? Haptics.performAndroidHapticsAsync(android[kind])
      : ios[kind]();
  buzz.catch(() => {});
}
