import type { MinesweeperSize } from "@miolos/games/minesweeper";
import { useSizeForm } from "@miolos/play/free-play/use-size-form";
import { minesweeperFreeMessages } from "@miolos/play/minesweeper/free-messages";
import { spacing } from "@miolos/ui/tokens";
import { Keyboard, View } from "react-native";

import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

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
          <Field
            label={`${label}, ${range}`}
            keyboardType="number-pad"
            selectTextOnFocus
            value={value}
            onChangeText={set}
            onSubmitEditing={play}
            style={{
              width: 64 * scale,
              fontVariant: ["tabular-nums"],
              textAlign: "center",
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
