import type { KeyboardState, TileState } from "@miolos/games/termo";
import {
  splitKey,
  splitKeyAria,
  type KeyMark,
} from "@miolos/play/free-play/use-termo-variant";
import {
  pressTermoKey,
  TERMO_KEY_ROWS,
  termoKeyAria,
  type TermoKeyHandlers,
} from "@miolos/play/termo/key-rows";
import { inkOnAccent } from "@miolos/ui/accents";
import type { Palette } from "@miolos/ui/tokens";
import { memo, useCallback, type ReactNode } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Line } from "react-native-svg";

import { alpha, useTheme } from "../theme";
import { KeyGlyph } from "../ui/key-glyph";
import { KeyRows } from "../ui/key-rows";
import { LinedLetter } from "../ui/lined-letter";
import { Raised } from "../ui/raised";
import { TapKey } from "../ui/tap-key";
import { inRows } from "./layout";

const LETTER_WIDTH = 100 / 11;
const LETTER_SIZE = 15;
const EDGE = 1.5;
const STRIP_HEIGHT = 18;
const STRIP_INSET = 2;

type KeyStates = readonly (KeyboardState | null)[];

export const TermoKeyboard = memo(function TermoKeyboard({
  states,
  gap,
  ...handlers
}: TermoKeyHandlers & {
  readonly states: KeyStates;
  readonly gap: number;
}) {
  return (
    <Keys gap={gap}>
      {(id, style) => (
        <Key id={id} style={style} states={states} {...handlers} />
      )}
    </Keys>
  );
});

export function TermoKeyboardSkeleton({
  gap,
  split,
}: {
  readonly gap: number;
  readonly split: boolean;
}) {
  return (
    <Keys gap={gap}>
      {(id, style) => (
        <View style={style}>
          <Face id={id} pressed={false} split={split} />
        </View>
      )}
    </Keys>
  );
}

function Keys({
  gap,
  children,
}: {
  readonly gap: number;
  readonly children: (id: string, style: ViewStyle) => ReactNode;
}) {
  return (
    <View
      testID="termo-keyboard"
      style={{
        alignSelf: "center",
        width: "100%",
        maxWidth: 350,
        marginTop: gap,
      }}
    >
      <View style={{ marginHorizontal: -2 }}>
        <KeyRows rows={TERMO_KEY_ROWS} letterWidth={LETTER_WIDTH}>
          {children}
        </KeyRows>
      </View>
    </View>
  );
}

function Key({
  id,
  style,
  states,
  onLetter,
  onEnter,
  onErase,
}: TermoKeyHandlers & {
  readonly id: string;
  readonly style: ViewStyle;
  readonly states: KeyStates;
}) {
  const press = useCallback(() => {
    pressTermoKey(id, { onLetter, onEnter, onErase });
  }, [id, onLetter, onEnter, onErase]);
  const { label, ...look } = keyView(id, states);

  return (
    <TapKey testID={`key-${id}`} label={label} onTap={press} style={style}>
      {(pressed) => (
        <Face id={id} pressed={pressed} split={states.length > 1} {...look} />
      )}
    </TapKey>
  );
}

function keyView(id: string, states: KeyStates) {
  const [first] = states;
  if (states.length === 1 && first != null) {
    return { label: termoKeyAria(id, first), tile: first[id] };
  }
  const { marks, struck } = splitKey(id, states);
  const label = splitKeyAria(id, marks);
  if (struck) {
    return { label, tile: "absent" } as const;
  }
  return marks.some((mark) => mark != null) ? { label, marks } : { label };
}

function keyLook(palette: Palette, tile: TileState | undefined) {
  const plain = {
    face: palette.paperCard,
    edge: palette.line,
    ink: palette.ink,
    line: null,
  };
  switch (tile) {
    case "correct":
      return {
        ...plain,
        face: palette.accentTermo,
        edge: palette.ink,
        ink: palette[inkOnAccent.termo],
      };
    case "present":
      return { ...plain, edge: palette.ink, line: 10 };
    case "absent":
      return {
        face: palette.paperTint,
        edge: palette.ink2,
        ink: palette.ink2,
        line: 1,
      };
    default:
      return plain;
  }
}

function Face({
  id,
  pressed,
  split,
  tile,
  marks,
}: {
  readonly id: string;
  readonly pressed: boolean;
  readonly split: boolean;
  readonly tile?: TileState | undefined;
  readonly marks?: readonly KeyMark[];
}) {
  const { palette } = useTheme();
  const { face, edge, ink, line } = keyLook(palette, tile);
  const command = id === "enter" || id === "erase";

  return (
    <View testID={`keyface-${id}`}>
      <Raised
        offset={tile === "absent" ? 0 : 2}
        shadowColor={alpha(palette.ink, 0.1)}
        travel={1}
        pressed={pressed}
        faceStyle={{
          height: 48,
          alignItems: "center",
          // A variant's letter sits above the strip, marked or not.
          ...(split && !command
            ? { justifyContent: "flex-start", paddingTop: STRIP_INSET }
            : { justifyContent: "center" }),
          borderWidth: EDGE,
          borderColor: edge,
          backgroundColor: face,
        }}
      >
        {marks === undefined ? null : <Segments marks={marks} />}
        {command ? (
          <KeyGlyph
            name={id === "enter" ? "enter" : "backspace"}
            size={19}
            color={ink}
          />
        ) : (
          <LinedLetter letter={id} size={LETTER_SIZE} color={ink} line={line} />
        )}
      </Raised>
    </View>
  );
}

function Segments({ marks }: { readonly marks: readonly KeyMark[] }) {
  return (
    <View
      style={{
        position: "absolute",
        right: STRIP_INSET,
        bottom: STRIP_INSET,
        left: STRIP_INSET,
        height: STRIP_HEIGHT,
        gap: 2,
      }}
    >
      {inRows(marks.length, 2).map((row, at) => (
        <View key={at} style={{ flex: 1, flexDirection: "row", gap: 2 }}>
          {row.map((board) => (
            <Segment key={board} mark={marks[board]} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Segment({ mark }: { readonly mark: KeyMark }) {
  const { palette } = useTheme();
  const look = {
    correct: { backgroundColor: palette.accentTermo },
    present: { borderWidth: EDGE, borderColor: palette.ink },
    absent: { backgroundColor: palette.paperTint },
  };

  // The frame sits inside: a border on a flex item would widen it.
  return (
    <View testID="segment" style={{ flex: 1 }}>
      {mark == null ? null : (
        <View
          style={[{ flex: 1, borderRadius: 2, overflow: "hidden" }, look[mark]]}
        >
          {mark === "absent" ? (
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Line
                x1="0"
                y1="0"
                x2="100%"
                y2="100%"
                stroke={palette.ink2}
                strokeWidth={1.2}
              />
            </Svg>
          ) : null}
        </View>
      )}
    </View>
  );
}
