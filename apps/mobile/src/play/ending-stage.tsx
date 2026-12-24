import { ENDING_SPREAD_MS, useEndingGlow } from "@miolos/play/play/ending";
import { useEffect, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { GLOW_MS } from "./glow";

export function EndingStage({
  over,
  won,
  ending,
  children,
}: {
  readonly over: boolean;
  readonly won: boolean;
  readonly ending: () => ReactNode;
  readonly children: (glowing: boolean) => ReactNode;
}): ReactElement {
  const { glowing, finish } = useEndingGlow({
    over,
    won,
    motion: !useReducedMotion(),
  });

  useEffect(() => {
    if (!glowing) {
      return;
    }
    const timer = setTimeout(finish, ENDING_SPREAD_MS + GLOW_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [glowing, finish]);

  if (over && !glowing) {
    return <>{ending()}</>;
  }

  return (
    <View style={{ flex: 1, pointerEvents: glowing ? "none" : "auto" }}>
      {children(glowing)}
    </View>
  );
}
