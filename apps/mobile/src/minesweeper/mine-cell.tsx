import {
  minesweeperCellLabel,
  type CellView,
} from "@miolos/play/minesweeper/view";
import { accentKey } from "@miolos/ui/accents";
import { dark, light, type Palette } from "@miolos/ui/tokens";
import { memo } from "react";
import {
  StyleSheet,
  View,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import Animated from "react-native-reanimated";

import { copy } from "../copy";
import { cellAccess } from "../play/cell-access";
import { glow } from "../play/glow";
import { mix, useTheme } from "../theme";
import { type } from "../ui/type";
import { FlagGlyph, MineGlyph } from "./glyphs";
import { BoardText, AnimatedBoardText } from "../ui/text";

function faces({ cellCover, cellOpen, accentApp }: Palette) {
  const lit = mix("white", cellCover, 0.4);
  const shaded = mix("black", cellCover, 0.28);
  const open: ViewStyle = {
    backgroundColor: cellOpen,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: mix("black", cellOpen, 0.16),
    // After a border of one opaque colour, Android draws a view's next bevel hollow.
    borderBottomColor: "transparent",
    borderRightColor: "transparent",
  };
  return {
    covered: {
      backgroundColor: cellCover,
      borderTopWidth: 2,
      borderLeftWidth: 2,
      borderBottomWidth: 3,
      borderRightWidth: 3,
      borderTopColor: lit,
      borderLeftColor: lit,
      borderBottomColor: shaded,
      borderRightColor: shaded,
    },
    open,
    hit: { ...open, backgroundColor: mix(accentApp, cellOpen, 0.3) },
  } satisfies Record<string, ViewStyle>;
}

const FACES = { light: faces(light), dark: faces(dark) };

const spark = { animationName: { "40%": { opacity: 1 } } } as const;

function faceOf(view: CellView, sunk: boolean): keyof typeof FACES.light {
  if (view === "hit") {
    return "hit";
  }
  return sunk ||
    typeof view === "number" ||
    view === "mine" ||
    view === "wrongFlag"
    ? "open"
    : "covered";
}

export function MineFace({
  left,
  top,
  size,
  fontSize,
  view,
  sunk = false,
  glowDelay = null,
  ...access
}: ViewProps & {
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly fontSize: number;
  readonly view: CellView;
  readonly sunk?: boolean;
  readonly glowDelay?: number | null;
}) {
  const { palette, scheme } = useTheme();
  const shine =
    glowDelay === null ? null : glow(palette, "minesweeper", glowDelay);
  const glyph = size * 0.72;

  return (
    <View
      {...access}
      style={[
        {
          position: "absolute",
          left,
          top,
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        },
        FACES[scheme][faceOf(view, sunk)],
      ]}
    >
      {shine === null ? null : (
        <Animated.View
          testID="glow"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: palette[accentKey.minesweeper],
              opacity: 0,
            },
            shine.face,
            spark,
          ]}
        />
      )}
      {view === "flag" || view === "wrongFlag" ? (
        <FlagGlyph
          size={glyph}
          pole={palette.ink}
          crossed={view === "wrongFlag"}
        />
      ) : view === "mine" || view === "hit" ? (
        <MineGlyph size={glyph} />
      ) : view === "hidden" || view === 0 ? null : (
        <Digit
          size={fontSize}
          color={
            view === "question"
              ? palette.ink2
              : palette[`mine${view}` as "mine1"]
          }
          shine={shine}
        >
          {view === "question" ? "?" : view}
        </Digit>
      )}
    </View>
  );
}

function Digit({
  size,
  color,
  shine,
  children,
}: {
  readonly size: number;
  readonly color: string;
  readonly shine: ReturnType<typeof glow> | null;
  readonly children: string | number;
}) {
  const style = [
    type.pencilNoteMatch,
    {
      fontSize: size,
      lineHeight: size * 1.2,
      fontVariant: ["tabular-nums"],
      color,
    } satisfies TextStyle,
  ];

  return shine === null ? (
    <BoardText style={style}>{children}</BoardText>
  ) : (
    <AnimatedBoardText style={[...style, shine.ink]}>
      {children}
    </AnimatedBoardText>
  );
}

const { marks } = copy.minesweeper;

function nextMark(
  view: CellView,
  questionMarks: boolean,
): keyof typeof marks | null {
  switch (view) {
    case "hidden":
      return "flag";
    case "flag":
      return questionMarks ? "question" : "unflag";
    case "question":
      return "unquestion";
    default:
      return null;
  }
}

export const MineCell = memo(function MineCell({
  index,
  row,
  column,
  questionMarks,
  onActivate,
  onMark,
  ...face
}: Omit<Parameters<typeof MineFace>[0], keyof ViewProps> & {
  readonly index: number;
  readonly row: number;
  readonly column: number;
  readonly questionMarks: boolean;
  readonly onActivate: (index: number) => void;
  readonly onMark: (index: number) => void;
}) {
  const offered = nextMark(face.view, questionMarks);

  return (
    <MineFace
      testID={`cell-${index}`}
      {...cellAccess({
        label: minesweeperCellLabel(row, column, face.view),
        actions:
          offered === null ? [] : [{ name: offered, label: marks[offered] }],
        onActivate: () => {
          onActivate(index);
        },
        onAction: (name) => {
          if (name === offered) {
            onMark(index);
          }
        },
      })}
      {...face}
    />
  );
});
