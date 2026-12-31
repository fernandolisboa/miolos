import type { SudokuGrid } from "@miolos/games/sudoku";
import { messages } from "@miolos/play/i18n";
import {
  DIGITS,
  mergedGrid,
  type DigitTally,
} from "@miolos/play/sudoku/engine";
import { digitKey, type DigitKey } from "@miolos/play/sudoku/keypad-view";
import type { SudokuDigit, SudokuPlayState } from "@miolos/play/sudoku/state";
import type { SudokuInput } from "@miolos/play/sudoku/use-sudoku-input";
import { inkOnAccent } from "@miolos/ui/accents";
import type { KeyGlyphName } from "@miolos/ui/key-glyphs";
import { radii, shadows, spacing, type Palette } from "@miolos/ui/tokens";
import { memo, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { accentTint, alpha, useTheme } from "../theme";
import { KeyGlyph } from "../ui/key-glyph";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { GAP } from "./geometry";
import { BoardText } from "../ui/text";

const KEY_HEIGHT = 48;

export const KEYPAD_HEIGHT = 2 * KEY_HEIGHT + spacing[2];

const ROW = { flexDirection: "row", gap: GAP } as const;

// Two of the six columns and the gap between them.
const WIDE = { flexGrow: 2, flexShrink: 1, flexBasis: GAP } as const;

const FACE = {
  height: KEY_HEIGHT,
  alignItems: "center",
  justifyContent: "center",
  borderWidth: 1.5,
} as const;

const copy = messages.games.sudoku.play.keypad;

export function Keypad({
  input,
  state,
}: {
  readonly input: SudokuInput;
  readonly state: SudokuPlayState;
}) {
  return (
    <Keys
      grid={mergedGrid(state.givens, state.entries)}
      noting={state.noting}
      input={input}
    />
  );
}

export function KeypadSkeleton() {
  return <Keys grid={[]} noting={false} input={null} />;
}

function Keys({
  grid,
  noting,
  input,
}: {
  readonly grid: SudokuGrid;
  readonly noting: boolean;
  readonly input: SudokuInput | null;
}) {
  const lock = input?.lock;
  const pressErase = lock?.pressErase;
  const erase = useMemo(
    () =>
      pressErase &&
      (() => {
        pressErase(true);
      }),
    [pressErase],
  );
  const keys = DIGITS.map((digit) => (
    <DigitButton
      key={digit}
      digit={digit}
      {...digitKey(grid, digit, noting)}
      locked={lock?.enabled === true ? lock.locked === digit : null}
      onPress={lock?.pressDigit}
    />
  ));

  return (
    <View style={{ gap: spacing[2] }}>
      <View style={ROW}>
        {keys.slice(0, 5)}
        <ToolButton
          glyph="pencil"
          label={copy.notingAria}
          on={noting}
          onPress={input?.toggleNoting}
        />
      </View>
      <View style={ROW}>
        {keys.slice(5)}
        <ToolButton glyph="backspace" label={copy.eraseAria} onPress={erase} />
      </View>
    </View>
  );
}

function digitLook(palette: Palette, tally: DigitTally, locked: boolean) {
  const { accentApp, ink2, line, paperCard } = palette;
  switch (tally) {
    case "open": {
      const accent = palette.accentSudoku;
      return {
        face: locked ? accent : paperCard,
        edge: accent,
        ink: locked ? palette[inkOnAccent.sudoku] : accent,
        shadow: accentTint(palette, "sudoku", 0.22),
      };
    }
    case "complete":
      return {
        face: locked ? ink2 : paperCard,
        edge: locked ? ink2 : line,
        ink: locked ? paperCard : alpha(ink2, 0.75),
        shadow: null,
      };
    case "over":
      return {
        face: locked ? accentApp : paperCard,
        edge: accentApp,
        ink: locked ? paperCard : accentApp,
        shadow: alpha(accentApp, 0.22),
      };
  }
}

const DigitButton = memo(function DigitButton({
  digit,
  tally,
  mark,
  label,
  locked,
  onPress,
}: DigitKey & {
  readonly digit: SudokuDigit;
  readonly locked: boolean | null;
  readonly onPress: SudokuInput["lock"]["pressDigit"] | undefined;
}) {
  const { palette } = useTheme();
  const look = digitLook(palette, tally, locked === true);

  return (
    <Pressable
      accessibilityLabel={label}
      disabled={onPress === undefined}
      onPress={() => {
        onPress?.(digit, true);
      }}
      style={{ flex: 1 }}
      {...toggle(locked)}
    >
      {({ pressed }) => (
        <Raised
          offset={look.shadow === null ? 0 : shadows.sm}
          travel={1}
          pressed={pressed}
          shadowColor={look.shadow ?? palette.line}
          faceStyle={{
            ...FACE,
            borderColor: look.edge,
            backgroundColor: look.face,
          }}
        >
          <BoardText style={[type.sudokuKey, { color: look.ink }]}>
            {digit}
          </BoardText>
          {mark === null ? null : (
            <BoardText
              style={[
                type.button,
                {
                  position: "absolute",
                  top: 2,
                  right: 4,
                  fontSize: 11,
                  lineHeight: 13,
                  color: look.ink,
                },
              ]}
            >
              {mark}
            </BoardText>
          )}
        </Raised>
      )}
    </Pressable>
  );
});

const ToolButton = memo(function ToolButton({
  glyph,
  label,
  on = null,
  onPress,
}: {
  readonly glyph: KeyGlyphName;
  readonly label: string;
  readonly on?: boolean | null;
  readonly onPress: (() => void) | undefined;
}) {
  const { palette } = useTheme();
  const active = on === true;

  return (
    <Pressable
      accessibilityLabel={label}
      disabled={onPress === undefined}
      onPress={onPress}
      style={glyph === "backspace" ? WIDE : { flex: 1 }}
      {...toggle(on)}
    >
      {({ pressed }) => (
        <Raised
          offset={active ? shadows.sm - 1 : shadows.sm}
          travel={1}
          pressed={pressed || active}
          shadowColor={
            active
              ? accentTint(palette, "sudoku", 0.22)
              : alpha(palette.ink, 0.1)
          }
          faceStyle={{
            ...FACE,
            borderColor: active ? palette.accentSudoku : palette.line,
            backgroundColor: palette.paperCard,
          }}
        >
          {active ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: radii.base - FACE.borderWidth,
                  backgroundColor: accentTint(palette, "sudoku", 0.14),
                },
              ]}
            />
          ) : null}
          <KeyGlyph
            name={glyph}
            size={25}
            color={active ? palette.accentSudoku : palette.ink}
          />
        </Raised>
      )}
    </Pressable>
  );
});

function toggle(checked: boolean | null) {
  return checked === null
    ? ({ accessibilityRole: "button" } as const)
    : ({
        accessibilityRole: "togglebutton",
        accessibilityState: { checked },
      } as const);
}
