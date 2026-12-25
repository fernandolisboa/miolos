import type { TermoVariant } from "@miolos/games/termo";
import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BoardPaper } from "../play/board-paper";
import { boardSide } from "../play/board-well";
import { useMeasured } from "../play/use-measured";
import { WaitingNote } from "../play/waiting-note";
import { TERMO_LAYOUT } from "./layout";

export function TermoWell({
  variant,
  note,
  children,
}: {
  readonly variant: TermoVariant;
  readonly note?: string | undefined;
  readonly children: (side: number) => ReactNode;
}) {
  const { ref, size: well, onLayout } = useMeasured();
  const { titled, fit, padding } = TERMO_LAYOUT[variant];
  const side = well === null ? 0 : boardSide(well, 0, fit);

  return (
    <View
      ref={ref}
      testID="board-well"
      onLayout={onLayout}
      style={{
        flex: 1,
        alignSelf: "stretch",
        minHeight: fit.floor,
        marginTop: titled ? 0 : spacing[2],
      }}
    >
      {well === null ? null : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: "center", justifyContent: "center" },
          ]}
        >
          <View
            testID="board-card"
            style={{ width: side, transform: [{ rotate: "0.7deg" }] }}
          >
            <BoardPaper game="termo" padding={padding}>
              {children(side)}
            </BoardPaper>
          </View>
          {note === undefined ? null : <WaitingNote>{note}</WaitingNote>}
        </View>
      )}
    </View>
  );
}
