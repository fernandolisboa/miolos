import { Platform, type ViewProps } from "react-native";

export function cellAccess({
  label,
  actions,
  onActivate,
  onAction,
}: {
  readonly label: string;
  readonly actions: readonly {
    readonly name: string;
    readonly label: string;
  }[];
  readonly onActivate: () => void;
  readonly onAction: (name: string) => void;
}): ViewProps {
  // A double tap reaches Android as an action and iOS as a tap; both would play twice.
  const android = Platform.OS === "android";
  return {
    accessible: true,
    accessibilityRole: "button",
    accessibilityLabel: label,
    accessibilityActions: android
      ? [{ name: "activate" }, ...actions]
      : actions,
    onAccessibilityAction: ({ nativeEvent: { actionName } }) => {
      if (actionName === "activate") {
        onActivate();
      } else {
        onAction(actionName);
      }
    },
    ...(android ? null : { onAccessibilityTap: onActivate }),
  };
}
