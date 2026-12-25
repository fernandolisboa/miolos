import { use, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { BoardPaper } from "../play/board-paper";
import { useMeasured } from "../play/use-measured";
import { WaitingNote } from "../play/waiting-note";
import { ScrollGrabs, useScrollCounters } from "../ui/desk";
import {
  CARD_PADDING,
  cardSide,
  SHADOW_ROOM,
  wellMinHeight,
  type Tracks,
} from "./layout";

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
  const counters = useScrollCounters(use(ScrollGrabs));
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
        <ScrollView
          key={`${tracks.rows}×${tracks.columns}`}
          testID="board-scroll"
          horizontal
          scrollEnabled={side > well.width - SHADOW_ROOM}
          {...counters}
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingRight: SHADOW_ROOM,
            paddingBottom: SHADOW_ROOM,
          }}
        >
          <View>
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
          </View>
        </ScrollView>
      )}
    </View>
  );
}
