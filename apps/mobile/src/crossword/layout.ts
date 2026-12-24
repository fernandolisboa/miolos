import { squareGrid } from "../play/square-grid";

export const GAP = 3;

const FIVE = {
  fit: { floor: 200, aspect: 0.98 },
  letter: { ratio: 0.09, max: 32 },
  numberAbove: false,
};
// Seven across leaves no room beside the number, so the letter sits under it.
const SEVEN: typeof FIVE = {
  fit: { floor: 232, aspect: 0.98 },
  letter: { ratio: 0.064, max: 23 },
  numberAbove: true,
};

export const crosswordLayout = (size: number) => (size === 7 ? SEVEN : FIVE);

export const crosswordGrid = (size: number, side: number) =>
  squareGrid(size, GAP, side);

export const cellBox = (size: number) => (index: number, side: number) =>
  crosswordGrid(size, side).boxOf(index);
