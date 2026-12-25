import {
  TERMO_VARIANTS,
  WORD_LENGTH,
  type KeyboardState,
  type TermoVariant,
} from "@miolos/games/termo";
import type {
  TermoVariantState,
  VariantBoard,
} from "@miolos/play/free-play/use-termo-variant";
import type { TermoPlay } from "@miolos/play/termo/types";
import { spacing } from "@miolos/ui/tokens";
import { useMemo } from "react";
import { Text, View } from "react-native";

import { useAnnouncement } from "../play/use-announcement";
import { useWinWave } from "../play/win-wave";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { cardGrid, finishedGrid, TERMO_LAYOUT, tilePoints } from "./layout";
import { TermoBoards } from "./termo-board";
import { TermoKeyboard, TermoKeyboardSkeleton } from "./termo-keyboard";
import { TermoWell } from "./termo-well";

export interface TermoGame extends Pick<
  TermoPlay,
  "type" | "erase" | "select" | "submit"
> {
  readonly state: Pick<
    TermoVariantState,
    "draft" | "cursor" | "pending" | "announcement" | "notice" | "noticeNonce"
  >;
  readonly boards: readonly VariantBoard[];
  readonly keyStates: readonly (KeyboardState | null)[];
}

export function TermoView({
  variant,
  game,
  glowing,
}: {
  readonly variant: TermoVariant;
  readonly game: TermoGame;
  readonly glowing: boolean;
}) {
  const { state } = game;
  const { noticeHeight, keyboardGap } = TERMO_LAYOUT[variant];
  useAnnouncement(state.announcement === "" ? null : state.announcement);
  useAnnouncement(state.notice, state.noticeNonce);

  return (
    <>
      <TermoWell variant={variant}>
        {(side) => (
          <LiveBoards
            variant={variant}
            side={side}
            game={game}
            glowing={glowing}
          />
        )}
      </TermoWell>
      <Notice text={state.notice} height={noticeHeight} />
      <TermoKeyboard
        states={game.keyStates}
        gap={keyboardGap}
        onLetter={game.type}
        onEnter={game.submit}
        onErase={game.erase}
      />
    </>
  );
}

function LiveBoards({
  variant,
  side,
  game: { state, boards, select },
  glowing,
}: {
  readonly variant: TermoVariant;
  readonly side: number;
  readonly game: TermoGame;
  readonly glowing: boolean;
}) {
  const { maxGuesses } = TERMO_VARIANTS[variant];
  const grid = useMemo(() => cardGrid(variant, side), [variant, side]);
  const cells = useMemo(
    () => tilePoints(grid, boards.length, maxGuesses),
    [grid, boards.length, maxGuesses],
  );
  const delays = useWinWave({
    glowing,
    cells,
    painted: (boards[0]?.guesses.length ?? 0) * WORD_LENGTH - 1,
    selected: null,
  });

  return (
    <TermoBoards
      boards={boards}
      rows={maxGuesses}
      grid={grid}
      draft={{ ...state, onSelect: select }}
      delays={delays}
    />
  );
}

const EMPTY_BOARD: VariantBoard = {
  guesses: [],
  activeRow: null,
  heldRow: null,
  editable: false,
};

export function TermoSkeleton({ variant }: { readonly variant: TermoVariant }) {
  const { boards, maxGuesses } = TERMO_VARIANTS[variant];
  const { noticeHeight, keyboardGap } = TERMO_LAYOUT[variant];

  return (
    <View aria-hidden style={{ flex: 1 }}>
      <TermoWell variant={variant}>
        {(side) => (
          <TermoBoards
            boards={Array.from({ length: boards }, () => EMPTY_BOARD)}
            rows={maxGuesses}
            grid={cardGrid(variant, side)}
          />
        )}
      </TermoWell>
      <Notice text={null} height={noticeHeight} />
      <TermoKeyboardSkeleton gap={keyboardGap} />
    </View>
  );
}

export function FinishedBoards({
  variant,
  boards,
}: {
  readonly variant: TermoVariant;
  readonly boards: readonly VariantBoard[];
}) {
  return (
    <TermoBoards
      boards={boards}
      rows={TERMO_VARIANTS[variant].maxGuesses}
      grid={finishedGrid(variant)}
    />
  );
}

function Notice({
  text,
  height,
}: {
  readonly text: string | null;
  readonly height: number;
}) {
  const { palette } = useTheme();

  return (
    <View
      testID="notice"
      style={{
        alignItems: "center",
        justifyContent: "center",
        minHeight: height,
        marginTop: spacing[2],
      }}
    >
      {text === null ? null : (
        <Text
          style={[
            type.note,
            {
              paddingVertical: spacing[1],
              paddingHorizontal: spacing[2],
              textAlign: "center",
              color: palette.ink2,
            },
          ]}
        >
          {text}
        </Text>
      )}
    </View>
  );
}
