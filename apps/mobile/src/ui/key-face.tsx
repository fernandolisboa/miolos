import type { ReactNode } from "react";

import { alpha, useTheme } from "../theme";
import { Raised } from "./raised";

export const KEY_EDGE = 1.5;

export function KeyFace({
  height,
  face,
  edge,
  offset = 2,
  pressed,
  children,
}: {
  readonly height: number;
  readonly face: string;
  readonly edge: string;
  readonly offset?: number;
  readonly pressed: boolean;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Raised
      offset={offset}
      shadowColor={alpha(palette.ink, 0.1)}
      travel={1}
      pressed={pressed}
      faceStyle={{
        height,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: KEY_EDGE,
        borderColor: edge,
        backgroundColor: face,
      }}
    >
      {children}
    </Raised>
  );
}
