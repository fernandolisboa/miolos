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

export function TermoKeyboardSkeleton({ gap }: { readonly gap: number }) {
  return (
    <Keys gap={gap}>
      {(id, style) => (
        <View style={style}>
          <Face id={id} pressed={false} />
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
      {(pressed) => <Face id={id} pressed={pressed} {...look} />}
    </TapKey>
  );
}

function keyView(id: string, states: KeyStates) {
  const [only, ...others] = states;
  if (only != null && others.length === 0) {
    return { label: termoKeyAria(id, only), tile: only[id] };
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
  tile,
  marks,
}: {
  readonly id: string;
  readonly pressed: boolean;
  readonly tile?: TileState | undefined;
  readonly marks?: readonly KeyMark[];
}) {
  const { palette } = useTheme();
  const { face, edge, ink, line } = keyLook(palette, tile);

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
          justifyContent: "center",
          borderWidth: EDGE,
          borderColor: edge,
          backgroundColor: face,
        }}
      >
        {marks === undefined ? null : <Segments marks={marks} />}
        {id === "enter" || id === "erase" ? (
          <KeyGlyph
            name={id === "enter" ? "enter" : "backspace"}
            size={19}
            color={ink}
          />
        ) : (
          <LinedLetter
            letter={id}
            size={LETTER_SIZE}
            color={ink}
            line={line}
            textStyle={
              marks === undefined
                ? null
                : {
                    textShadowColor: palette.paperCard,
                    textShadowOffset: { width: 0, height: 0 },
                    textShadowRadius: 2,
                  }
            }
          />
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
        top: 3,
        right: 3,
        bottom: 3,
        left: 3,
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
