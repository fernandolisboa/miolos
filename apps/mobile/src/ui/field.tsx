import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState, type ComponentProps } from "react";
import { TextInput } from "react-native";

import { useTheme } from "../theme";
import { MAX_SCALE, Text } from "./text";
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

// For a field on a card, whose paper would hide the field's own.
export function LabelledField({
  label,
  style,
  ...props
}: ComponentProps<typeof Field>) {
  const { palette } = useTheme();

  return (
    <>
      <Text
        aria-hidden
        style={[type.kicker, { marginTop: spacing[4], color: palette.ink2 }]}
      >
        {label}
      </Text>
      <Field
        {...props}
        label={label}
        style={[
          { marginTop: spacing[2], backgroundColor: palette.paperDesk },
          style,
        ]}
      />
    </>
  );
}
