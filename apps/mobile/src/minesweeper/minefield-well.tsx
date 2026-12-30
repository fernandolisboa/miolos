import { use, type ReactNode } from "react";
import { View } from "react-native";

import { BoardPaper } from "../play/board-paper";
import { useMeasured } from "../play/use-measured";
import { WaitingNote } from "../play/waiting-note";
import { ScrollGrabs } from "../ui/desk";
import { CARD_PADDING, cardSide, wellMinHeight, type Tracks } from "./layout";
import { SidewaysScroll } from "./sideways-scroll";

export function MinefieldWell({
  tracks,
  note,
  children,
}: {
  readonly tracks: Tracks;
  readonly note?: string;
  readonly children: (side: number) => ReactNode;
}) {
  const { ref, size: well, onLayout } = useMeasured();
  const grabs = use(ScrollGrabs);
  const side = well === null ? 0 : cardSide(tracks, well);

  return (
    <View
      ref={ref}
      testID="board-well"
      onLayout={onLayout}
      style={{
        flex: 1,
        alignSelf: "stretch",
        minHeight: wellMinHeight(tracks.rows),
      }}
    >
      {well === null ? null : (
        <SidewaysScroll
          key={`${tracks.rows}×${tracks.columns}`}
          room={well.width}
          card={side}
          grabs={grabs}
        >
          <View
            testID="board-card"
            aria-hidden={note !== undefined}
            style={{ width: side }}
          >
            <BoardPaper game="minesweeper" padding={CARD_PADDING}>
              {children(side)}
            </BoardPaper>
          </View>
          {note === undefined ? null : <WaitingNote>{note}</WaitingNote>}
        </SidewaysScroll>
      )}
    </View>
  );
}
