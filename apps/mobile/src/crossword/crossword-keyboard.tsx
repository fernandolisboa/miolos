import { messages } from "@miolos/play/i18n";
import { qwertySlots } from "@miolos/play/play/qwerty";
import { radii } from "@miolos/ui/tokens";
import { memo, useCallback } from "react";
import { Text, View, type ViewStyle } from "react-native";

import { useTheme } from "../theme";
import { KeyGlyph } from "../ui/key-glyph";
import { KeyRows } from "../ui/key-rows";
import { TapKey } from "../ui/tap-key";
import { type } from "../ui/type";

const KEY_ROWS = qwertySlots(["erase"]);
const KEY_HEIGHT = 44;
const LETTER = 8.9;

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
  const move = pressed ? 1 : 0;

  return (
    <View
      testID={`keyface-${id}`}
      style={{
        height: KEY_HEIGHT,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1.5,
        borderColor: palette.line,
        borderRadius: radii.base,
        backgroundColor: palette.paperCard,
        transform: [{ translateX: move }, { translateY: move }],
      }}
    >
      {id === "erase" ? (
        <KeyGlyph name="backspace" size={20} color={palette.ink} />
      ) : (
        <Text
          allowFontScaling={false}
          style={[
            type.button,
            {
              fontSize: 16,
              lineHeight: 19,
              textTransform: "uppercase",
              color: palette.ink,
            },
          ]}
        >
          {id}
        </Text>
      )}
    </View>
  );
}
