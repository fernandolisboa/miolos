import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type { TapMode } from "@miolos/play/minesweeper/state";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { memo } from "react";
import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";

import { Segment, Tray } from "../play/segments";
import { FlagGlyph } from "./glyphs";

const copy = minesweeperMessages.tap;
const MODES = ["open", "flag"] as const;

export const TapModeToggle = memo(function TapModeToggle({
  mode,
  onChange,
}: {
  readonly mode: TapMode;
  readonly onChange: (mode: TapMode) => void;
}) {
  return (
    <View style={{ marginTop: spacing[4] }}>
      <Tray>
        {MODES.map((option) => (
          <Segment
            key={option}
            accent="minesweeper"
            label={copy[option]}
            width={56}
            height={touchTargetMin}
            active={mode === option}
            onPress={() => {
              onChange(option);
            }}
          >
            {(ink) =>
              option === "flag" ? (
                <FlagGlyph size={24} pole={ink} />
              ) : (
                <Svg width={24} height={24} viewBox="0 0 24 24">
                  <Rect
                    x={4.5}
                    y={4.5}
                    width={15}
                    height={15}
                    fill="none"
                    stroke={ink}
                    strokeWidth={2.5}
                  />
                  <Rect x={9} y={9} width={6} height={6} fill={ink} />
                </Svg>
              )
            }
          </Segment>
        ))}
      </Tray>
    </View>
  );
});
