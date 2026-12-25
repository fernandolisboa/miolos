"use client";

import {
  MINESWEEPER_CUSTOM_LIMITS,
  customMinesweeperSize,
  maxCustomMines,
  type MinesweeperSize,
} from "@miolos/games/minesweeper";
import { useState } from "react";

import { minesweeperFreeMessages } from "../minesweeper/free-messages";

const copy = minesweeperFreeMessages.custom;

type Key = keyof MinesweeperSize;

const KEYS: readonly Key[] = ["rows", "columns", "mines"];

function asText(size: MinesweeperSize): Record<Key, string> {
  return {
    rows: String(size.rows),
    columns: String(size.columns),
    mines: String(size.mines),
  };
}

function clamped(values: Record<Key, string>): MinesweeperSize {
  return customMinesweeperSize(
    Number(values.rows),
    Number(values.columns),
    Number(values.mines),
  );
}

export function useSizeForm(
  size: MinesweeperSize,
  onPlay: (size: MinesweeperSize) => void,
) {
  const [values, setValues] = useState(() => asText(size));
  const { rows, columns } = clamped(values);
  const limits = {
    rows: MINESWEEPER_CUSTOM_LIMITS.rows,
    columns: MINESWEEPER_CUSTOM_LIMITS.columns,
    mines: {
      min: MINESWEEPER_CUSTOM_LIMITS.mines.min,
      max: maxCustomMines(rows, columns),
    },
  };

  return {
    fields: KEYS.map((key) => {
      const { min, max } = limits[key];
      return {
        key,
        label: copy[key],
        value: values[key],
        min,
        max,
        range: copy.range(min, max),
        set: (text: string) => {
          setValues((current) => ({ ...current, [key]: text }));
        },
      };
    }),
    submit: () => {
      const next = clamped(values);
      setValues(asText(next));
      onPlay(next);
    },
  };
}
