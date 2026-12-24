import type { Accent } from "@miolos/ui/accents";
import { Text } from "react-native";

import { useTheme } from "../theme";
import { SheetFrame } from "./sheet-frame";
import { type } from "./type";

export function RulesSheet({
  visible,
  text,
  accent,
  onClose,
}: {
  readonly visible: boolean;
  readonly text: string;
  readonly accent: Accent;
  readonly onClose: () => void;
}) {
  const { palette } = useTheme();

  return (
    <SheetFrame
      name="rules"
      visible={visible}
      accent={accent}
      onClose={onClose}
    >
      <Text style={[type.note, { color: palette.ink }]}>{text}</Text>
    </SheetFrame>
  );
}
