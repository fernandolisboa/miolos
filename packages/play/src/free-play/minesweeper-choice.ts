import { MINESWEEPER_LEVELS } from "@miolos/games/minesweeper";

import { minesweeperFreeMessages } from "../minesweeper/free-messages";
import type { MinesweeperFreeLevel } from "../minesweeper/state";
import { choice, type Choice } from "./choice";

const copy = minesweeperFreeMessages.levels;

const LEVELS: readonly MinesweeperFreeLevel[] = [
  "beginner",
  "intermediate",
  "expert",
  "custom",
];

export function minesweeperLevelChoice(
  level: MinesweeperFreeLevel,
  onSelect: (level: MinesweeperFreeLevel) => void,
): Choice {
  return choice({
    label: copy.label,
    options: LEVELS,
    selected: level,
    optionLabel: (option) => copy[option],
    optionAria: (option) => {
      if (option === "custom") {
        return copy.customAria;
      }
      const { rows, columns, mines } = MINESWEEPER_LEVELS[option];
      return copy.aria(copy[option], rows, columns, mines);
    },
    onSelect,
  });
}
