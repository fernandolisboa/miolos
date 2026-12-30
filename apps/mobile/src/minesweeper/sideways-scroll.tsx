import { spacing } from "@miolos/ui/tokens";
import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { mix, useTheme } from "../theme";
import { useScrollCounters } from "../ui/desk";
import { SHADOW_ROOM } from "./layout";

type Side = "left" | "right";

const SHADE = { light: 0.28, dark: 0.6 } as const;

export function SidewaysScroll({
  room,
  card,
  grabs,
  children,
}: {
  readonly room: number;
  readonly card: number;
  readonly grabs: Parameters<typeof useScrollCounters>[0];
  readonly children: ReactNode;
}) {
  const counters = useScrollCounters(grabs);
  const [x, setX] = useState(0);
  const [band, setBand] = useState({ top: 0, height: 0 });
  const hidden = card - room;

  return (
    <View style={StyleSheet.absoluteFill}>
      <ScrollView
        testID="board-scroll"
        style={StyleSheet.absoluteFill}
        horizontal
        scrollEnabled={hidden + SHADOW_ROOM > 0}
        {...counters}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          setX(nativeEvent.contentOffset.x);
        }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingRight: SHADOW_ROOM,
          paddingBottom: SHADOW_ROOM,
        }}
      >
        <View
          testID="board-band"
          onLayout={({ nativeEvent: { layout } }) => {
            setBand({ top: layout.y, height: layout.height });
          }}
        >
          {children}
        </View>
      </ScrollView>
      {hidden > 1 && x > 1 ? <Edge side="left" {...band} /> : null}
      {hidden > 1 && x < hidden - 1 ? <Edge side="right" {...band} /> : null}
    </View>
  );
}

// An SVG gradient: a background gradient over a scroll crashed the Android emulator (#557).
function Edge({
  side,
  top,
  height,
}: {
  readonly side: Side;
  readonly top: number;
  readonly height: number;
}) {
  const { palette, scheme } = useTheme();
  const shade = mix("black", palette.paperCard, 1);
  const [from, to] = side === "left" ? [SHADE[scheme], 0] : [0, SHADE[scheme]];

  return (
    <View
      testID={`board-edge-${side}`}
      style={{
        position: "absolute",
        [side]: 0,
        top,
        height,
        width: spacing[5],
        pointerEvents: "none",
      }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={side} x1="0" y1="0" x2="1" y2="0">
            <Stop offset={0} stopColor={shade} stopOpacity={from} />
            <Stop offset={1} stopColor={shade} stopOpacity={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${side})`} />
      </Svg>
    </View>
  );
}
