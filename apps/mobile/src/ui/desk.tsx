import { spacing } from "@miolos/ui/tokens";
import {
  createContext,
  use,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  ScrollView,
  View,
  type HostInstance,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "../theme";
import { useKeyboardRoom } from "./keyboard-room";

const TILE = `${spacing[6]}px ${spacing[6]}px`;

// Drawn over the page, inside its scroll, so it never needs the status bar's room.
export const DeskNotice = createContext<ReactNode>(null);

export const ScrollGrabs = createContext<RefObject<number>>({ current: 0 });

const DeskScroll = createContext<RefObject<ScrollViewInstance | null>>({
  current: null,
});

export function useTopOfDesk(turn: number) {
  const view = useRef<HostInstance>(null);
  const shown = useRef(turn);
  const scroll = use(DeskScroll);
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    const page = scroll.current?.getInnerViewRef();
    if (turn === shown.current || !page) {
      return;
    }
    shown.current = turn;
    // Not animated: on iOS a keyboard that opens stops a scroll half way.
    view.current?.measureLayout(page, (_x, y) => {
      scroll.current?.scrollTo({ y: y - top - spacing[3], animated: false });
    });
  }, [turn, scroll, top]);

  return view;
}

export function useScrollCounters(grabsRef: RefObject<number>) {
  const count = () => {
    grabsRef.current += 1;
  };
  return { onScrollBeginDrag: count, onMomentumScrollEnd: count };
}

export function Desk({ children }: { readonly children: ReactNode }) {
  const { palette, dot } = useTheme();
  const grabs = useRef(0);
  const counters = useScrollCounters(grabs);
  const notice = use(DeskNotice);
  const insets = useSafeAreaInsets();
  const { scroll, room } = useKeyboardRoom();

  return (
    <View style={{ flex: 1, backgroundColor: palette.paperDesk }}>
      <ScrollView
        ref={scroll}
        testID="desk"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        {...counters}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top,
          paddingRight: insets.right,
          paddingBottom: insets.bottom + room,
          paddingLeft: insets.left,
          backgroundImage: `radial-gradient(${dot} 1px, transparent 1px)`,
          backgroundSize: TILE,
        }}
      >
        {notice}
        <DeskScroll value={scroll}>
          <ScrollGrabs value={grabs}>{children}</ScrollGrabs>
        </DeskScroll>
      </ScrollView>
      <StatusScrim height={insets.top} color={palette.paperDesk} />
    </View>
  );
}

// Keeps the status bar legible. Flat: a gradient crashed the Android emulator (#557).
function StatusScrim({
  height,
  color,
}: {
  readonly height: number;
  readonly color: string;
}) {
  return (
    <View
      testID="status-scrim"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height,
        pointerEvents: "none",
        backgroundColor: color,
      }}
    />
  );
}
