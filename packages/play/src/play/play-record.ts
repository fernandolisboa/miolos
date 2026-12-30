import {
  completionOutcomeSchema,
  CROSSWORD_SIZES,
  crosswordCellsSchema,
  DAILY_MINESWEEPER_SIZE,
  hintsUsedSchema,
  isoDateString,
  minesweeperCellIndexSchema,
  nonogramSizeSchema,
  queensSizeSchema,
  sudokuDigitSchema,
  TERMO_MAX_GUESSES,
  TERMO_WORD_LENGTH,
  termoGuessWordSchema,
  termoTilesSchema,
  type Game,
} from "@miolos/core";
import { z } from "zod";

import { platform, type KeyValueStore } from "../platform";
import { MISTAKE_LIMIT } from "./mistakes";
import { elapsedMs } from "./timer";
import type { PlayCore } from "./types";

const STORAGE_PREFIX = "miolos:play:";

export const ELAPSED_CAP_MS = 86_400_000;

export const playRecordKey = (game: Game, date: string) =>
  `${STORAGE_PREFIX}${game}:${date}`;

const recordHeaderShape = {
  v: z.literal(1),
  date: isoDateString,
  elapsedMs: z.number().int().min(0).max(ELAPSED_CAP_MS),
  hintsUsed: hintsUsedSchema,
  concluded: z.boolean(),
  pendingSync: z.boolean(),
  syncOutcome: z.enum(["pending", "recorded", "rejected"]),
};

const mistakeCells = (cells: number) =>
  z
    .array(
      z
        .int()
        .min(0)
        .max(cells - 1),
    )
    .min(1)
    .max(MISTAKE_LIMIT)
    .optional();

function insideBoard(
  record: {
    readonly entries: readonly unknown[];
    readonly mistakes?: readonly number[];
  },
  ctx: z.RefinementCtx,
): void {
  if (record.mistakes?.some((cell) => cell >= record.entries.length)) {
    ctx.addIssue({
      code: "custom",
      message: "mistakes must index the cells of the board",
      path: ["mistakes"],
    });
  }
}

type RecordHeader = z.infer<z.ZodObject<typeof recordHeaderShape>>;

export function recordHeader(
  state: PlayCore,
  now: number,
  closed: boolean,
  hintsUsed: number,
): RecordHeader {
  return {
    v: 1,
    date: state.date,
    elapsedMs: elapsedMs(state.timer, now),
    hintsUsed,
    concluded: closed,
    pendingSync: closed,
    syncOutcome: "pending",
  };
}

export const binairoPlayRecordSchema = z.strictObject({
  ...recordHeaderShape,
  game: z.literal("binairo"),
  entries: z.array(z.union([z.literal(0), z.literal(1), z.null()])).length(64),
  mistakes: mistakeCells(64),

  grid: z
    .array(z.union([z.literal(0), z.literal(1)]))
    .length(64)
    .optional(),
});

export type BinairoPlayRecord = z.infer<typeof binairoPlayRecordSchema>;

export const sudokuPlayRecordSchema = z.strictObject({
  ...recordHeaderShape,
  game: z.literal("sudoku"),
  entries: z.array(z.union([sudokuDigitSchema, z.null()])).length(81),

  notes: z.array(z.int().min(0).max(511)).length(81).optional(),
  mistakes: mistakeCells(81),

  grid: z.array(sudokuDigitSchema).length(81).optional(),
});

export type SudokuPlayRecord = z.infer<typeof sudokuPlayRecordSchema>;

function sizedBinaryRecordSchema<const G extends Game, S extends number>(
  game: G,
  sizeSchema: z.ZodUnion<readonly z.ZodLiteral<S>[]>,
) {
  const maxCells = Math.max(
    ...sizeSchema.options.map((option) => option.value ** 2),
  );
  return z
    .strictObject({
      ...recordHeaderShape,
      game: z.literal(game),
      size: sizeSchema,

      entries: z
        .array(z.union([z.literal(0), z.literal(1), z.null()]))
        .max(maxCells),

      grid: z
        .array(z.union([z.literal(0), z.literal(1)]))
        .max(maxCells)
        .optional(),
      mistakes: mistakeCells(maxCells),
    })
    .superRefine((record, ctx) => {
      insideBoard(record, ctx);
      const size = record.size;
      const cells = size ** 2;
      if (record.entries.length !== cells) {
        ctx.addIssue({
          code: "custom",
          message: `entries must hold ${String(cells)} cells on a ${String(size)}×${String(size)} board`,
          path: ["entries"],
        });
      }
      if (record.grid !== undefined && record.grid.length !== cells) {
        ctx.addIssue({
          code: "custom",
          message: `grid must hold ${String(cells)} cells on a ${String(size)}×${String(size)} board`,
          path: ["grid"],
        });
      }
    });
}

export const nonogramPlayRecordSchema = sizedBinaryRecordSchema(
  "nonogram",
  nonogramSizeSchema,
);

export type NonogramPlayRecord = z.infer<typeof nonogramPlayRecordSchema>;

const queensMaxSide = Math.max(
  ...queensSizeSchema.options.map((option) => option.value),
);
const queensCellIndex = z
  .int()
  .min(0)
  .max(queensMaxSide ** 2 - 1);

export const queensPlayRecordSchema = sizedBinaryRecordSchema(
  "queens",
  queensSizeSchema,
)
  .extend({
    autoCrossed: z
      .array(
        z.strictObject({
          cell: queensCellIndex,
          by: z
            .array(queensCellIndex)
            .min(1)
            .max(queensMaxSide ** 2),
        }),
      )
      .max(queensMaxSide ** 2)
      .optional(),
  })
  .superRefine((record, ctx) => {
    const cells = record.size ** 2;
    const outside = (record.autoCrossed ?? []).some(
      ({ cell, by }) => cell >= cells || by.some((queen) => queen >= cells),
    );
    if (outside) {
      ctx.addIssue({
        code: "custom",
        message: `autoCrossed must index the ${String(cells)} cells of the board`,
        path: ["autoCrossed"],
      });
    }
  });

export type QueensPlayRecord = z.infer<typeof queensPlayRecordSchema>;

export const termoPlayRecordSchema = z
  .strictObject({
    ...recordHeaderShape,
    game: z.literal("termo"),

    guesses: z
      .array(
        z.strictObject({
          guess: termoGuessWordSchema,
          tiles: termoTilesSchema,
        }),
      )
      .max(TERMO_MAX_GUESSES),

    answer: z.string().length(TERMO_WORD_LENGTH).optional(),

    outcome: completionOutcomeSchema.optional(),
  })
  .superRefine((record, ctx) => {
    const wonAt = record.guesses.findIndex((row) =>
      row.tiles.every((tile) => tile === "correct"),
    );
    if (wonAt !== -1 && wonAt !== record.guesses.length - 1) {
      ctx.addIssue({
        code: "custom",
        message: "no guess may follow a winning row",
        path: ["guesses"],
      });
    }
    if (record.concluded !== (record.answer !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "answer is written exactly when the board closes",
        path: ["answer"],
      });
    }
    if (record.concluded !== (record.outcome !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "outcome is written exactly when the board closes",
        path: ["outcome"],
      });
    }
    if (record.concluded && record.guesses.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "a closed board has at least one judged guess",
        path: ["guesses"],
      });
    }
  });

export type TermoPlayRecord = z.infer<typeof termoPlayRecordSchema>;

export const crosswordPlayRecordSchema = z
  .strictObject({
    ...recordHeaderShape,
    game: z.literal("crossword"),
    entries: crosswordCellsSchema,
    grid: crosswordCellsSchema.optional(),
    mistakes: mistakeCells(Math.max(...CROSSWORD_SIZES) ** 2),
  })
  .refine(
    (record) =>
      record.grid === undefined || record.grid.length === record.entries.length,
    { message: "a solved grid has as many cells as the entries" },
  )
  .superRefine(insideBoard);

export type CrosswordPlayRecord = z.infer<typeof crosswordPlayRecordSchema>;

export const MINESWEEPER_ENTRIES = [
  { open: false, mark: null },
  { open: true, mark: null },
  { open: false, mark: "flag" },
  { open: false, mark: "question" },
] as const;

export const minesweeperPlayRecordSchema = z
  .strictObject({
    ...recordHeaderShape,
    game: z.literal("minesweeper"),
    entries: z
      .array(
        z
          .number()
          .int()
          .min(0)
          .max(MINESWEEPER_ENTRIES.length - 1),
      )
      .length(DAILY_MINESWEEPER_SIZE.rows * DAILY_MINESWEEPER_SIZE.columns),
    hit: minesweeperCellIndexSchema.nullable().optional(),
  })
  .refine((record) => record.concluded === (record.hit !== undefined), {
    message: "hit is written exactly when the board closes",
    path: ["hit"],
  });

export type MinesweeperPlayRecord = z.infer<typeof minesweeperPlayRecordSchema>;

export const playRecordSchema = z.discriminatedUnion("game", [
  binairoPlayRecordSchema,
  crosswordPlayRecordSchema,
  minesweeperPlayRecordSchema,
  nonogramPlayRecordSchema,
  queensPlayRecordSchema,
  sudokuPlayRecordSchema,
  termoPlayRecordSchema,
]);

export type PlayRecord = z.infer<typeof playRecordSchema>;

export function boardOf(record: PlayRecord): string {
  return JSON.stringify(
    { ...record, elapsedMs: 0, pendingSync: false, syncOutcome: "pending" },
    sortedKeys,
  );
}

// A record a game has just built and the same record parsed back from the
// store order their keys differently.
function sortedKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
  );
}

export function isPlayedRecord(record: PlayRecord): boolean {
  if (!record.concluded) {
    return false;
  }
  switch (record.game) {
    case "termo":
      return record.outcome === "lost";
    case "minesweeper":
      return record.hit !== null && record.hit !== undefined;
    default:
      return false;
  }
}

function storage(): KeyValueStore | undefined {
  try {
    return platform().storage.open();
  } catch {
    return undefined;
  }
}

export const WRITE_PROBE_KEY = "miolos:write-probe";

// The probe stands for a whole record: a store with room for a bare key but
// not for one of these passes a token write and still loses the real one.
export const WRITE_PROBE_BYTES = 2048;

const WRITE_PROBE_VALUE = "x".repeat(WRITE_PROBE_BYTES);

export function playRecordsWritable(): boolean {
  const store = storage();
  if (store === undefined) {
    return false;
  }
  let writable = false;
  try {
    store.setItem(WRITE_PROBE_KEY, WRITE_PROBE_VALUE);
    writable = true;
    store.removeItem(WRITE_PROBE_KEY);
  } catch {
    return writable;
  }
  return true;
}

function playRecordKeys(store: KeyValueStore): string[] {
  const keys: string[] = [];
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key !== null && key.startsWith(STORAGE_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}

function parseAt(store: KeyValueStore, key: string): PlayRecord | undefined {
  const raw = store.getItem(key);
  if (raw === null) {
    return undefined;
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const parsed = playRecordSchema.safeParse(json);
  return parsed.success ? parsed.data : undefined;
}

function recordAt(store: KeyValueStore, key: string): PlayRecord | undefined {
  const record = parseAt(store, key);
  return record !== undefined && playRecordKey(record.game, record.date) === key
    ? record
    : undefined;
}

export function readPlayRecord(
  game: Game,
  date: string,
): PlayRecord | undefined {
  const store = storage();
  if (store === undefined) {
    return undefined;
  }
  return recordAt(store, playRecordKey(game, date));
}

const refusedConclusions = new Set<string>();

export function conclusionWasRefused(game: Game, date: string): boolean {
  return refusedConclusions.has(playRecordKey(game, date));
}

export function writePlayRecord(record: PlayRecord): void {
  const store = storage();
  if (store === undefined) {
    return;
  }
  const clamped: PlayRecord = {
    ...record,

    elapsedMs: Math.min(Math.max(record.elapsedMs, 0), ELAPSED_CAP_MS),
  };
  const key = playRecordKey(clamped.game, clamped.date);
  try {
    store.setItem(key, JSON.stringify(clamped));
    refusedConclusions.delete(key);
  } catch {
    // A blocked or full store loses the local copy, never the turn.
    if (clamped.concluded) {
      refusedConclusions.add(key);
    }
  }
}

export function hasConcludedRecord(): boolean {
  const store = storage();
  return (
    store !== undefined &&
    playRecordKeys(store).some(
      (key) => recordAt(store, key)?.concluded === true,
    )
  );
}

export function listPendingRecords(): PlayRecord[] {
  const store = storage();
  if (store === undefined) {
    return [];
  }
  const pending: PlayRecord[] = [];
  for (const key of playRecordKeys(store)) {
    const record = recordAt(store, key);
    if (record?.pendingSync === true) {
      pending.push(record);
    }
  }
  return pending;
}

const RETAINED_PAST_RECORDS = 50;

export function prunePlayRecords(keepDate: string): void {
  const store = storage();
  if (store === undefined) {
    return;
  }
  if (store.getItem(WRITE_PROBE_KEY) !== null) {
    store.removeItem(WRITE_PROBE_KEY);
  }
  const candidates: { key: string; date: string }[] = [];
  for (const key of playRecordKeys(store)) {
    const record = parseAt(store, key);
    if (record === undefined) {
      continue;
    }
    if (playRecordKey(record.game, record.date) !== key) {
      store.removeItem(key);
      continue;
    }
    if (!record.pendingSync && record.date < keepDate) {
      candidates.push({ key, date: record.date });
    }
  }

  candidates.sort((a, b) =>
    a.date === b.date
      ? a.key.localeCompare(b.key)
      : b.date.localeCompare(a.date),
  );
  for (const stale of candidates.slice(RETAINED_PAST_RECORDS)) {
    store.removeItem(stale.key);
  }
}
