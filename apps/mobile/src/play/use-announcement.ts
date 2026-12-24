import { useEffect } from "react";
import { AccessibilityInfo } from "react-native";

export function useAnnouncement(text: string | null, turn = 0): void {
  useEffect(() => {
    if (text !== null) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text, turn]);
}
