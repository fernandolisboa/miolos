import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState, type ComponentProps } from "react";
import { TextInput } from "react-native";

import { useTheme } from "../theme";
import { MAX_SCALE } from "./text";
import { type } from "./type";

export function Field({
  label,
  style,
  ...props
}: Omit<ComponentProps<typeof TextInput>, "onFocus" | "onBlur"> & {
  readonly label: string;
}) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      {...props}
      maxFontSizeMultiplier={MAX_SCALE}
      accessibilityLabel={label}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      style={[
        {
          minHeight: touchTargetMin,
          paddingVertical: 0,
          paddingHorizontal: spacing[2],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: focused ? palette.ink : palette.line,
          borderRadius: radii.base,
          fontFamily: type.button.fontFamily,
          fontSize: 16,
          color: palette.ink,
        },
        style,
      ]}
    />
  );
}
