import type { Choice } from "@miolos/play/free-play/choice";
import { radii, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, View } from "react-native";

import { alpha, useTheme } from "../theme";

export function ChoiceToggle({
  choice: { options, selected, onSelect },
  toggle: { on, off, icon },
}: {
  readonly choice: Choice;
  readonly toggle: NonNullable<Choice["toggle"]>;
}) {
  const { palette } = useTheme();
  const pressed = selected === on;
  const move = pressed ? 1 : 0;

  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: pressed }}
      accessibilityLabel={options.find(({ key }) => key === on)?.aria}
      onPress={() => {
        onSelect(pressed ? off : on);
      }}
    >
      <View
        style={{
          width: touchTargetMin,
          height: touchTargetMin,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: pressed ? 1.5 : 1,
          borderColor: pressed ? palette.ink : palette.line,
          borderRadius: radii.base,
          backgroundColor: pressed ? palette.paperTint : palette.paperCard,
          boxShadow: pressed
            ? `inset 2px 2px 0 ${alpha(palette.ink, 0.14)}`
            : undefined,
          transform: [{ translateX: move }, { translateY: move }],
        }}
      >
        {icon}
      </View>
    </Pressable>
  );
}
