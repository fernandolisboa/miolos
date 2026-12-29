import { messages } from "@miolos/play/i18n";
import { qwertySlots } from "@miolos/play/play/qwerty";
import { memo, useCallback } from "react";
import { View, type ViewStyle } from "react-native";

import { useTheme } from "../theme";
import { KeyFace } from "../ui/key-face";
import { KeyGlyph } from "../ui/key-glyph";
import { KeyRows } from "../ui/key-rows";
import { LinedLetter } from "../ui/lined-letter";
import { TapKey } from "../ui/tap-key";

const KEY_ROWS = qwertySlots(["erase"]);
const KEY_HEIGHT = 44;
const LETTER = 8.9;
const LETTER_SIZE = 15;

const copy = messages.games.crossword.play.keyboard;

interface Writers {
  readonly onLetter: (letter: string) => void;
  readonly onErase: () => void;
}

export const CrosswordKeyboard = memo(function CrosswordKeyboard(
  writers: Writers,
) {
  return <Rows writers={writers} />;
});

export function CrosswordKeyboardSkeleton() {
  return <Rows writers={null} />;
}

function Rows({ writers }: { readonly writers: Writers | null }) {
  return (
    <KeyRows rows={KEY_ROWS} letterWidth={LETTER}>
      {(id, style) =>
        writers === null ? (
          <View style={style}>
            <Face id={id} pressed={false} />
          </View>
        ) : (
          <Key id={id} style={style} {...writers} />
        )
      }
    </KeyRows>
  );
}

function Key({
  id,
  style,
  onLetter,
  onErase,
}: Writers & { readonly id: string; readonly style: ViewStyle }) {
  const write = useCallback(() => {
    if (id === "erase") {
      onErase();
    } else {
      onLetter(id);
    }
  }, [id, onLetter, onErase]);

  return (
    <TapKey
      testID={`key-${id}`}
      label={id === "erase" ? copy.eraseAria : copy.letterAria(id)}
      onTap={write}
      style={style}
    >
      {(pressed) => <Face id={id} pressed={pressed} />}
    </TapKey>
  );
}

function Face({
  id,
  pressed,
}: {
  readonly id: string;
  readonly pressed: boolean;
}) {
  const { palette } = useTheme();

  return (
    <View testID={`keyface-${id}`}>
      <KeyFace
        height={KEY_HEIGHT}
        face={palette.paperCard}
        edge={palette.line}
        pressed={pressed}
      >
        {id === "erase" ? (
          <KeyGlyph name="backspace" size={19} color={palette.ink} />
        ) : (
          <LinedLetter
            letter={id}
            size={LETTER_SIZE}
            color={palette.ink}
            line={null}
          />
        )}
      </KeyFace>
    </View>
  );
}
