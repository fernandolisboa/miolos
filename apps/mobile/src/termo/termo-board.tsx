import { WORD_LENGTH, type TileState } from "@miolos/games/termo";
import type { VariantBoard } from "@miolos/play/free-play/use-termo-variant";
import { messages } from "@miolos/play/i18n";
import { rowAria, rowLetter } from "@miolos/play/termo/row-view";
import type { TermoDraft } from "@miolos/play/termo/state";
import type { TermoJudgedRow } from "@miolos/play/termo/types";
import { inkOnAccent } from "@miolos/ui/accents";
import { durations, easeSettle, radii, type Palette } from "@miolos/ui/tokens";
import { memo, type ComponentProps } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { CELL_BORDER } from "../play/cell-parts";
import { glow } from "../play/glow";
import { useTheme } from "../theme";
import { LinedLetter, type Settle } from "../ui/lined-letter";
import { inRows, type TermoGrid } from "./layout";

const copy = messages.games.termo.play;
const variantCopy = messages.freePlay.variant;

const STAGGER = 60;
export const REVEAL_MS = durations.fast + (WORD_LENGTH - 1) * STAGGER;

const SLOTS = Array.from({ length: WORD_LENGTH }, (_unused, slot) => slot);
const EMPTY = SLOTS.map(() => "");

const settle: Settle = {
  transitionDuration: durations.fast,
  transitionTimingFunction: cubicBezier(...easeSettle),
};
const REVEAL = SLOTS.map((slot) => ({
  ...settle,
  transitionDelay: slot * STAGGER,
}));

type Mark = TileState | "held" | "typed" | "empty";

function tileLook(palette: Palette, mark: Mark) {
  const plain = {
    face: palette.paperDesk,
    edge: palette.ink2,
    ink: palette.ink,
    line: null,
  };
  switch (mark) {
    case "correct":
      return {
        ...plain,
        face: palette.accentTermo,
        edge: palette.ink,
        ink: palette[inkOnAccent.termo],
      };
    case "present":
      return { ...plain, edge: palette.ink, line: "under" } as const;
    case "absent":
      return {
        face: palette.paperTint,
        edge: palette.lineSoft,
        ink: palette.ink2,
        line: "through",
      } as const;
    case "empty":
      return { ...plain, edge: palette.line };
    default:
      return plain;
  }
}

const tileFace = (
  palette: Palette,
  { tile }: TermoGrid,
  mark: Mark,
  caret = false,
) => {
  const { face, edge } = tileLook(palette, mark);
  return {
    width: tile,
    height: tile,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: caret ? 2 : CELL_BORDER,
    borderStyle: mark === "held" ? "dashed" : "solid",
    borderColor: caret ? palette.ink : edge,
    borderRadius: radii.cell,
    backgroundColor: face,
  } as const;
};

function TileLetter({
  letter,
  fontSize,
  mark,
  ...motion
}: Pick<
  ComponentProps<typeof LinedLetter>,
  "letter" | "settle" | "textStyle"
> & {
  readonly fontSize: number;
  readonly mark: Mark;
}) {
  const { palette } = useTheme();
  const { ink, line } = tileLook(palette, mark);

  return letter === "" ? null : (
    <LinedLetter
      letter={letter}
      size={fontSize}
      color={ink}
      line={
        line === null ? null : line === "under" ? 0.316 * fontSize + 5.9 : 0.5
      }
      {...motion}
    />
  );
}

interface RowPlace {
  readonly board: number;
  readonly boards: number;
  readonly row: number;
  readonly rows: number;
  readonly grid: TermoGrid;
}

const rowName = ({ board, boards }: RowPlace, ...names: readonly string[]) =>
  [
    ...(boards === 1 ? [] : [variantCopy.boardAria(board + 1, boards)]),
    ...names,
  ].join(", ");

const rowStyle = ({ tileGap }: TermoGrid) =>
  ({ flexDirection: "row", gap: tileGap }) as const;

// A held row and its judged row are this one mounted view, so the reveal has
// colours to move from.
const TermoRow = memo(function TermoRow({
  judged,
  held,
  delays,
  ...place
}: RowPlace & {
  readonly judged: TermoJudgedRow | undefined;
  readonly held: string | null;
  readonly delays: readonly number[] | null;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const { board, row, rows, grid } = place;
  const start = (board * rows + row) * WORD_LENGTH;

  return (
    <View
      testID={`row-${board}-${row}`}
      accessible
      accessibilityLabel={rowName(
        place,
        rowAria({ row, maxGuesses: rows, judged, held }),
      )}
      style={rowStyle(grid)}
    >
      {SLOTS.map((slot) => {
        const mark = judged?.tiles[slot] ?? (held === null ? "empty" : "held");
        const motion =
          reduced || mark === "empty"
            ? null
            : mark === "held"
              ? settle
              : REVEAL[slot];
        const delay = delays?.[start + slot];
        const shine =
          delay === undefined
            ? undefined
            : glow(palette, "termo", REVEAL_MS + delay);
        return (
          <Animated.View
            key={slot}
            testID={`tile-${board}-${row}-${slot}`}
            style={[
              tileFace(palette, grid, mark),
              motion && {
                ...motion,
                transitionProperty: ["backgroundColor", "borderColor"],
              },
              shine?.face,
            ]}
          >
            <TileLetter
              letter={rowLetter(judged, held, slot)}
              fontSize={grid.fontSize}
              mark={mark}
              settle={motion}
              textStyle={shine?.ink}
            />
          </Animated.View>
        );
      })}
    </View>
  );
});

export interface BoardDraft extends Pick<TermoDraft, "draft" | "cursor"> {
  readonly pending: string | null;
  readonly onSelect: (slot: number) => void;
}

const typed = (letter: string) => (letter === "" ? "empty" : "typed");

function ActiveRow({
  draft: { draft, cursor, onSelect },
  ...place
}: RowPlace & { readonly draft: BoardDraft }) {
  const { palette } = useTheme();
  const { board, row, rows, grid } = place;

  return (
    <View testID={`row-${board}-${row}`} style={rowStyle(grid)}>
      {draft.map((letter, slot) => {
        const caret = slot === cursor;
        const name = copy.cellAria(slot + 1, WORD_LENGTH, letter);
        return (
          <Pressable
            key={slot}
            testID={`tile-${board}-${row}-${slot}`}
            accessibilityRole="button"
            accessibilityLabel={
              caret
                ? rowName(place, copy.rowActiveAria(row + 1, rows), name)
                : name
            }
            accessibilityState={{ selected: caret }}
            hitSlop={grid.tileGap / 2}
            onPress={() => {
              onSelect(slot);
            }}
            style={tileFace(palette, grid, typed(letter), caret)}
          >
            <TileLetter
              letter={letter}
              fontSize={grid.fontSize}
              mark={typed(letter)}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

function MirrorRow({
  draft,
  ...place
}: RowPlace & { readonly draft: readonly string[] }) {
  const { palette } = useTheme();
  const { board, row, rows, grid } = place;

  return (
    <View
      testID={`row-${board}-${row}`}
      accessible
      accessibilityLabel={rowName(place, copy.rowActiveAria(row + 1, rows))}
      style={rowStyle(grid)}
    >
      {draft.map((letter, slot) => (
        <View
          key={slot}
          testID={`tile-${board}-${row}-${slot}`}
          style={tileFace(palette, grid, typed(letter))}
        >
          <TileLetter
            letter={letter}
            fontSize={grid.fontSize}
            mark={typed(letter)}
          />
        </View>
      ))}
    </View>
  );
}

const NO_DRAFT: BoardDraft = {
  draft: EMPTY,
  cursor: 0,
  pending: null,
  onSelect: () => undefined,
};

export function TermoBoards({
  boards,
  rows,
  grid,
  draft = NO_DRAFT,
  delays = null,
}: {
  readonly boards: readonly VariantBoard[];
  readonly rows: number;
  readonly grid: TermoGrid;
  readonly draft?: BoardDraft;
  readonly delays?: readonly number[] | null;
}) {
  return (
    <View style={{ gap: grid.rowGap }}>
      {inRows(boards.length, grid.across).map((line, at) => (
        <View key={at} style={{ flexDirection: "row", gap: grid.columnGap }}>
          {line.map((board) => (
            <TermoBoard
              key={board}
              view={boards[board]!}
              place={{ board, boards: boards.length, rows, grid }}
              draft={draft}
              delays={delays}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function TermoBoard({
  view: { guesses, activeRow, heldRow, editable },
  place,
  draft,
  delays,
}: {
  readonly view: VariantBoard;
  readonly place: Omit<RowPlace, "row">;
  readonly draft: BoardDraft;
  readonly delays: readonly number[] | null;
}) {
  return (
    <View style={{ gap: place.grid.tileGap }}>
      {Array.from({ length: place.rows }, (_unused, row) => {
        const held = row === heldRow ? draft.pending : null;
        if (row !== activeRow || held !== null) {
          return (
            <TermoRow
              key={row}
              {...place}
              row={row}
              judged={guesses[row]}
              held={held}
              delays={delays}
            />
          );
        }
        return editable ? (
          <ActiveRow key={row} {...place} row={row} draft={draft} />
        ) : (
          <MirrorRow key={row} {...place} row={row} draft={draft.draft} />
        );
      })}
    </View>
  );
}
