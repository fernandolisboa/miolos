import { messages } from "@miolos/play/i18n";
import { memo } from "react";
import { View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import {
  drawnRuns,
  RAIL_STYLE,
  railGap,
  runBox,
  type Rail,
  type RailRun,
} from "./rails";
import { toneFill, toneInk } from "./tones";
import { BoardText } from "../ui/text";

const NONE_PLACED: readonly boolean[] = [];

export type RailKind = keyof typeof RAIL_STYLE;

export function railLabel(
  kind: RailKind,
  index: number,
  rail: Rail,
  placed: readonly boolean[] = NONE_PLACED,
): string {
  const { rowCluesAria, columnCluesAria } = messages.games.nonogram.play;
  const say = kind === "row" ? rowCluesAria : columnCluesAria;
  return say(
    index + 1,
    rail.map(({ name }) => name),
    placed,
  );
}

export const ClueRail = memo(
  function ClueRail({
    kind,
    index,
    rail,
    placed = NONE_PLACED,
    ...spot
  }: RailProps) {
    return (
      <View
        testID={`clues-${kind}-${index}`}
        accessible
        accessibilityLabel={railLabel(kind, index, rail, placed)}
        style={[
          { position: "absolute", ...spot, gap: railGap(kind, rail) },
          RAIL_STYLE[kind],
        ]}
      >
        {drawnRuns(rail).map((run, at) => (
          <Clue key={at} run={run} struck={placed[at] === true} />
        ))}
      </View>
    );
  },
  (before, after) =>
    before.rail === after.rail &&
    before.width === after.width &&
    before.height === after.height &&
    before.left === after.left &&
    before.top === after.top &&
    (before.placed ?? NONE_PLACED).join() ===
      (after.placed ?? NONE_PLACED).join(),
);

interface RailProps {
  readonly kind: RailKind;
  readonly index: number;
  readonly rail: Rail;
  readonly placed?: readonly boolean[] | undefined;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function Clue({
  run,
  struck,
}: {
  readonly run: RailRun;
  readonly struck: boolean;
}) {
  const { palette } = useTheme();
  const { tone, length } = run;
  const box = runBox(run);
  const ink =
    tone !== null
      ? toneInk(palette, tone)
      : struck
        ? palette.ink2
        : palette.ink;

  return (
    <View
      style={[
        { ...box, alignItems: "center", justifyContent: "center" },
        tone === null
          ? null
          : {
              borderWidth: 1,
              borderColor: palette.ink,
              borderRadius: 2,
              backgroundColor: toneFill(palette, tone),
            },
      ]}
    >
      <BoardText
        style={[
          type.clue,
          {
            // Wider than its box, or a rounded measure would break "10" in two.
            width: box.width + 4,
            textAlign: "center",
            fontVariant: ["tabular-nums"],
            color: ink,
          },
          struck && tone === null
            ? { textDecorationLine: "line-through" }
            : null,
        ]}
      >
        {length}
      </BoardText>
      {struck && tone !== null ? (
        <View
          testID="strike"
          style={{
            position: "absolute",
            left: 0.5,
            right: 0.5,
            height: 2,
            backgroundColor: ink,
          }}
        />
      ) : null}
    </View>
  );
}
