import type { MinesweeperSize } from "@miolos/games/minesweeper";
import { useSizeForm } from "@miolos/play/free-play/use-size-form";
import { minesweeperFreeMessages } from "@miolos/play/minesweeper/free-messages";
import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState } from "react";
import { Keyboard, TextInput, View } from "react-native";

import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { type } from "../ui/type";
import { MAX_SCALE, Text, useTextFit } from "../ui/text";

export function MinesweeperSizeForm({
  size,
  onPlay,
}: {
  readonly size: MinesweeperSize;
  readonly onPlay: (size: MinesweeperSize) => void;
}) {
  const { palette } = useTheme();
  const { fields, submit } = useSizeForm(size, onPlay);
  const { scale } = useTextFit();
  const [focused, setFocused] = useState<string | null>(null);
  const play = () => {
    Keyboard.dismiss();
    submit();
  };

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "flex-start",
        justifyContent: "center",
        rowGap: spacing[2],
        columnGap: spacing[3],
        marginBottom: spacing[4],
      }}
    >
      {fields.map(({ key, label, value, range, set }) => (
        <View key={key} style={{ alignItems: "center", gap: spacing[1] }}>
          <Text aria-hidden style={[type.kicker, { color: palette.ink2 }]}>
            {label}
          </Text>
          <TextInput
            maxFontSizeMultiplier={MAX_SCALE}
            accessibilityLabel={`${label}, ${range}`}
            keyboardType="number-pad"
            selectTextOnFocus
            value={value}
            onChangeText={set}
            onSubmitEditing={play}
            onFocus={() => {
              setFocused(key);
            }}
            onBlur={() => {
              setFocused(null);
            }}
            style={{
              width: 64 * scale,
              minHeight: touchTargetMin,
              paddingVertical: 0,
              paddingHorizontal: spacing[2],
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: focused === key ? palette.ink : palette.line,
              borderRadius: radii.base,
              fontFamily: type.button.fontFamily,
              fontSize: 16,
              fontVariant: ["tabular-nums"],
              textAlign: "center",
              color: palette.ink,
            }}
          />
          <Text
            aria-hidden
            style={[
              type.note,
              {
                fontSize: 12,
                lineHeight: 15,
                fontVariant: ["tabular-nums"],
                color: palette.ink2,
              },
            ]}
          >
            {range}
          </Text>
        </View>
      ))}
      <View style={{ marginTop: type.kicker.lineHeight * scale + spacing[1] }}>
        <Button
          variant="accent"
          accent="minesweeper"
          label={minesweeperFreeMessages.custom.play}
          onPress={play}
        />
      </View>
    </View>
  );
}
