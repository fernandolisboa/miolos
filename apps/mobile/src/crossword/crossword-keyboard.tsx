import { messages } from "@miolos/play/i18n";
import { qwertySlots, type KeySlot } from "@miolos/play/play/qwerty";
import { radii, spacing } from "@miolos/ui/tokens";
import { memo, useCallback } from "react";
import { Text, View } from "react-native";

import { cellAccess } from "../play/cell-access";
import { useTheme } from "../theme";
import { KeyGlyph } from "../ui/key-glyph";
import { TapKey } from "../ui/tap-key";
import { type } from "../ui/type";

const KEY_ROWS = qwertySlots(["erase"]);
const KEY_HEIGHT = 44;
const LETTER = 8.9;
const HALF_GAP = spacing[1] / 2;

export const PANEL = {
  alignSelf: "center",
  width: "100%",
  maxWidth: 350,
} as const;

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
    <View style={[PANEL, { gap: spacing[1] }]}>
      {KEY_ROWS.map((row, at) => (
        <View
          key={at}
          style={{
            flexDirection: "row",
            paddingLeft: `${(((row[0]?.column ?? 1) - 1) / 2) * LETTER}%`,
          }}
        >
          {row.map((slot) =>
            writers === null ? (
              <View key={slot.id} style={slotStyle(slot)}>
                <Face id={slot.id} pressed={false} />
              </View>
            ) : (
              <Key key={slot.id} slot={slot} {...writers} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const slotStyle = ({ id }: KeySlot) =>
  ({
    ...(id === "erase" ? { flex: 1 } : { width: `${LETTER}%` }),
    paddingHorizontal: HALF_GAP,
  }) as const;

const Key = memo(function Key({
  slot,
  onLetter,
  onErase,
}: Writers & { readonly slot: KeySlot }) {
  const { id } = slot;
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
      onTap={write}
      style={slotStyle(slot)}
      {...cellAccess({
        label: id === "erase" ? copy.eraseAria : copy.letterAria(id),
        actions: [],
        onActivate: write,
        onAction: () => undefined,
      })}
    >
      {(pressed) => <Face id={id} pressed={pressed} />}
    </TapKey>
  );
});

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
        <KeyGlyph name="backspace" size={25} color={palette.ink} />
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
