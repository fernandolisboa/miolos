import type { ComponentProps } from "react";

import { PlayFrame } from "../play/play-frame";
import { useDailyPlace } from "./daily-place";

export function DailyFrame(
  frame: Pick<
    ComponentProps<typeof PlayFrame>,
    "game" | "clock" | "state" | "children"
  >,
) {
  const { back, rules, note } = useDailyPlace();

  return <PlayFrame {...frame} back={back} rules={rules} underTitle={note} />;
}
