import { generateBinairo } from "@miolos/games/binairo";

import { BinairoFreeScreen } from "../free-play/binairo-free-screen";

// Row 1 and column 1 are empty, so a flow can draw a stroke across and down,
// and finish the game. .maestro names these cells by their values here.
const SOLUTION = [
  "11001001",
  "01100110",
  "00110011",
  "10011001",
  "11001100",
  "00110110",
  "01001011",
  "10110100",
].flatMap((row) => Array.from(row, (digit) => (digit === "1" ? 1 : 0)));

export const PARTIDA: ReturnType<typeof generateBinairo> = {
  size: 8,
  seed: 0,
  weekday: 1,
  givens: SOLUTION.map((value, i) => (i < 8 || i % 8 === 0 ? null : value)),
  solution: SOLUTION,
  givensCount: 49,
  requiredTier: 1,
};

const DEPS = { generate: () => PARTIDA, pickSeed: () => PARTIDA.seed };

export function Partida() {
  return <BinairoFreeScreen deps={DEPS} />;
}
