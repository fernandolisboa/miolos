import { use, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useMeasured } from "../play/use-measured";
import { accentTint, useTheme } from "../theme";
import { ScrollGrabs } from "../ui/desk";
import { Raised } from "../ui/raised";
import {
  CARD_PADDING,
  cardSide,
  SHADOW,
  SHADOW_ROOM,
  wellMinHeight,
  type Tracks,
} from "./layout";

export function MinefieldWell({
  tracks,
  children,
}: {
  readonly tracks: Tracks;
  readonly children: (side: number) => ReactNode;
}) {
  const { palette } = useTheme();
  const { ref, size: well, onLayout } = useMeasured();
  const grabsRef = use(ScrollGrabs);
  const side = well === null ? 0 : cardSide(tracks, well);
  const count = () => {
    grabsRef.current += 1;
  };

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
          testID="board-scroll"
          horizontal
          scrollEnabled={side > well.width - SHADOW_ROOM}
          onScrollBeginDrag={count}
          onMomentumScrollEnd={count}
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingRight: SHADOW_ROOM,
            paddingBottom: SHADOW_ROOM,
          }}
        >
          <View testID="board-card" style={{ width: side }}>
            <Raised
              offset={SHADOW}
              shadowColor={accentTint(palette, "minesweeper", 0.2)}
              faceStyle={{
                padding: CARD_PADDING,
                backgroundColor: palette.paperCard,
                borderWidth: 1,
                borderColor: palette.line,
              }}
            >
              {children(side)}
            </Raised>
          </View>
        </ScrollView>
      )}
    </View>
  );
}
