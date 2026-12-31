import {
  TERMO_VARIANTS,
  WORD_LENGTH,
  type KeyboardState,
  type TermoBoardStatus,
  type TermoVariant,
} from "@miolos/games/termo";
import type {
  TermoVariantState,
  VariantBoard,
} from "@miolos/play/free-play/use-termo-variant";
import { messages } from "@miolos/play/i18n";
import type { TermoPlay } from "@miolos/play/termo/types";
import { spacing } from "@miolos/ui/tokens";
import { useMemo } from "react";
import { Pressable, View } from "react-native";

import { useAnnouncement } from "../play/use-announcement";
import { useWinWave } from "../play/win-wave";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { cardGrid, finishedGrid, TERMO_LAYOUT, tilePoints } from "./layout";
import { TermoBoards } from "./termo-board";
import { TermoKeyboard, TermoKeyboardSkeleton } from "./termo-keyboard";
import { TermoWell } from "./termo-well";
import { Text, useTextFit } from "../ui/text";

const NOTICE_LINE = 18;

export interface TermoGame extends Pick<
  TermoPlay,
  "type" | "erase" | "select" | "submit"
> {
  readonly state: Pick<
    TermoVariantState,
    "draft" | "cursor" | "pending" | "announcement" | "notice" | "noticeNonce"
  >;
  readonly status: TermoBoardStatus;
  readonly boards: readonly VariantBoard[];
  readonly keyStates: readonly (KeyboardState | null)[];
}

export function useClassicGame(play: TermoPlay): TermoGame {
  const { state, activeRow, heldRow, keyboardState } = play;
  const keyStates = useMemo(() => [keyboardState], [keyboardState]);

  return {
    ...play,
    status: state.status === "solved" ? "won" : state.status,
    keyStates,
    boards: [{ guesses: state.guesses, activeRow, heldRow, editable: true }],
  };
}

export function TermoView({
  variant,
  game,
  glowing,
  onRetry,
}: {
  readonly variant: TermoVariant;
  readonly game: TermoGame;
  readonly glowing: boolean;
  readonly onRetry?: (() => void) | undefined;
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
      <Notice text={state.notice} height={noticeHeight} onRetry={onRetry} />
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

export function TermoSkeleton({
  variant,
  note,
}: {
  readonly variant: TermoVariant;
  readonly note?: string;
}) {
  const { boards, maxGuesses } = TERMO_VARIANTS[variant];
  const { noticeHeight, keyboardGap } = TERMO_LAYOUT[variant];

  return (
    <>
      <TermoWell variant={variant} note={note}>
        {(side) => (
          <View aria-hidden>
            <TermoBoards
              boards={Array.from({ length: boards }, () => EMPTY_BOARD)}
              rows={maxGuesses}
              grid={cardGrid(variant, side)}
            />
          </View>
        )}
      </TermoWell>
      <Notice text={null} height={noticeHeight} />
      <View aria-hidden>
        <TermoKeyboardSkeleton gap={keyboardGap} split={boards > 1} />
      </View>
    </>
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
  onRetry,
}: {
  readonly text: string | null;
  readonly height: number;
  readonly onRetry?: (() => void) | undefined;
}) {
  const { palette } = useTheme();
  const { scale, stacked } = useTextFit();

  return (
    <View
      testID="notice"
      style={{
        flexDirection: stacked ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        gap: spacing[2],
        minHeight: height * scale,
        marginTop: spacing[2],
      }}
    >
      {text === null ? null : (
        <Text
          style={[
            type.note,
            {
              flexShrink: 1,
              lineHeight: NOTICE_LINE,
              paddingHorizontal: spacing[2],
              textAlign: "center",
              color: palette.ink2,
            },
          ]}
        >
          {text}
        </Text>
      )}
      {onRetry === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          hitSlop={spacing[3]}
          onPress={onRetry}
        >
          <Text
            style={[
              type.button,
              { color: palette.ink, textDecorationLine: "underline" },
            ]}
          >
            {messages.games.termo.play.retry}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
