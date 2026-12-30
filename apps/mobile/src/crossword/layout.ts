import { clamp, squareGrid } from "../play/square-grid";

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

// A small cell has no room beside its number, so the letter sits lower.
export function crosswordMarks(size: number, card: number) {
  return size === 7
    ? { number: 9, drop: 0 }
    : {
        number: clamp(9, card * 0.04, 10),
        drop: clamp(0, (300 - card) * 0.07, 7),
      };
}

export const crosswordGrid = (size: number, side: number) =>
  squareGrid(size, GAP, side);

export const cellBox = (size: number) => (index: number, side: number) =>
  crosswordGrid(size, side).boxOf(index);
