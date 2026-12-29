import { messages } from "@miolos/play/i18n";
import { sudokuCellLabel, sudokuTone } from "@miolos/play/sudoku/cell-view";
import {
  asDigit,
  DIGITS,
  type CellHighlight,
} from "@miolos/play/sudoku/engine";
import { noteDigits } from "@miolos/play/sudoku/notes";
import type { SudokuCellValue, SudokuDigit } from "@miolos/play/sudoku/state";
import { inkOnAccent } from "@miolos/ui/accents";
import { radii } from "@miolos/ui/tokens";
import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { copy } from "../copy";
import {
  CELL_BORDER,
  cellFace,
  CellTint,
  ViolatingEdge,
} from "../play/cell-parts";
import { glow } from "../play/glow";
import { WrongMark } from "../play/wrong-mark";
import { alpha, useTheme } from "../theme";
import { type } from "../ui/type";
import { cellLook } from "./cell-look";
import { GAP, pencilStrokes } from "./geometry";

const NOTES_INSET = 1.5;
const CARET_INSET = 1;

const { digitAria, noteDigitAria } = messages.games.sudoku.play.keypad;
const cellActions = (label: (digit: number) => string) => [
  ...DIGITS.map((digit) => ({ name: String(digit), label: label(digit) })),
  { name: "erase", label: copy.erase },
];
const WRITE_ACTIONS = cellActions(digitAria);
const NOTE_ACTIONS = cellActions(noteDigitAria);

export const SudokuCell = memo(function SudokuCell({
  index,
  left,
  top,
  size,
  fontSize,
  noteSize,
  given,
  value,
  invalid,
  wrong,
  hinted,
  selected,
  highlight,
  notes,
  noteMatch,
  noting,
  where,
  main,
  anti,
  glowDelay,
  onTap,
  onWrite,
  onErase,
}: {
  readonly index: number;
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly fontSize: number;
  readonly noteSize: number;
  readonly given: boolean;
  readonly value: SudokuCellValue;
  readonly invalid: boolean;
  readonly wrong: boolean;
  readonly hinted: boolean;
  readonly selected: boolean;
  readonly highlight: CellHighlight | null;
  readonly notes: number;
  readonly noteMatch: SudokuDigit | null;
  readonly noting: boolean;
  readonly where: string | undefined;
  readonly main: boolean;
  readonly anti: boolean;
  readonly glowDelay: number | null;
  readonly onTap: (index: number) => void;
  readonly onWrite: (index: number, digit: SudokuDigit) => void;
  readonly onErase: (index: number) => void;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const tone = sudokuTone({ given, value, invalid, hinted });
  const look = cellLook(palette, tone, highlight);
  const digits = noteDigits(notes);
  const shine = glowDelay === null ? null : glow(palette, "sudoku", glowDelay);
  const inner = size - 2 * CELL_BORDER;

  return (
    <Pressable
      testID={`cell-${index}`}
      accessibilityRole="button"
      accessibilityLabel={sudokuCellLabel(index, {
        given,
        value,
        invalid,
        wrong,
        notes: digits,
        where,
      })}
      accessibilityState={{ selected }}
      accessibilityActions={given ? [] : noting ? NOTE_ACTIONS : WRITE_ACTIONS}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        const digit = asDigit(Number(actionName));
        if (digit !== null) {
          onWrite(index, digit);
        } else if (actionName === "erase") {
          onErase(index);
        }
      }}
      hitSlop={GAP / 2}
      onPress={() => {
        onTap(index);
      }}
      style={{ position: "absolute", left, top, width: size, height: size }}
    >
      {({ pressed }) => (
        <Animated.View
          testID={`face-${index}`}
          style={[{ flex: 1 }, ...cellFace({ look, pressed, reduced, shine })]}
        >
          {look.tint === null ? null : <CellTint color={look.tint} />}
          {main || anti ? (
            <Svg
              width={inner}
              height={inner}
              style={{ position: "absolute", left: 0, top: 0 }}
            >
              <Path
                testID={`stroke-${index}`}
                d={pencilStrokes(inner, { main, anti })}
                stroke={alpha(palette.ink, 0.4)}
                strokeWidth={0.75}
              />
            </Svg>
          ) : null}
          {tone === "violating" ? <ViolatingEdge /> : null}
          {value === null ? (
            <Notes
              digits={digits}
              match={noteMatch}
              area={inner - 2 * NOTES_INSET}
              fontSize={noteSize}
            />
          ) : (
            <Animated.Text
              allowFontScaling={false}
              style={[
                look.cut,
                {
                  fontSize,
                  lineHeight: fontSize * 1.2,
                  fontVariant: ["tabular-nums"],
                  color: look.ink,
                },
                shine?.ink,
              ]}
            >
              {value}
            </Animated.Text>
          )}
          {wrong ? <WrongMark cell={size} /> : null}
          {selected ? (
            <View
              testID={`caret-${index}`}
              style={{
                position: "absolute",
                inset: CARET_INSET - CELL_BORDER,
                borderWidth: 2,
                borderColor: look.caret,
                borderRadius: radii.cell - CARET_INSET,
              }}
            />
          ) : null}
        </Animated.View>
      )}
    </Pressable>
  );
});

function Notes({
  digits,
  match,
  area,
  fontSize,
}: {
  readonly digits: readonly SudokuDigit[];
  readonly match: SudokuDigit | null;
  readonly area: number;
  readonly fontSize: number;
}) {
  const { palette } = useTheme();
  // The chip fills its own third and no more, or it would hide its neighbour.
  const track = area / 3;
  const at = (step: number) => NOTES_INSET + track * step;

  return digits.map((digit) => (
    <View
      key={digit}
      testID="note"
      style={{
        position: "absolute",
        left: at((digit - 1) % 3),
        top: at(Math.floor((digit - 1) / 3)),
        width: track,
        height: track,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: Math.min(3, track / 4),
        backgroundColor: digit === match ? palette.accentSudoku : undefined,
      }}
    >
      <Text
        allowFontScaling={false}
        style={[
          digit === match ? type.pencilNoteMatch : type.pencilNote,
          {
            // The third can be shorter than the line, and Android would cut the digit.
            height: fontSize * 1.2,
            fontSize,
            lineHeight: fontSize * 1.2,
            color: digit === match ? palette[inkOnAccent.sudoku] : palette.ink2,
          },
        ]}
      >
        {digit}
      </Text>
    </View>
  ));
}
