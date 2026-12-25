import { devCopy } from "./copy";

export const devScreens = [
  { name: "galeria", label: devCopy.gallery },
  { name: "motor", label: devCopy.engine },
  { name: "atualizar", label: devCopy.update },
  { name: "partida", label: devCopy.game },
  { name: "partida-sudoku", label: devCopy.sudokuGame },
  { name: "partida-cruzadinha", label: devCopy.crosswordGame },
  { name: "partida-nonogram", label: devCopy.nonogramGame },
  { name: "partida-rainhas", label: devCopy.queensGame },
  { name: "partida-campo-minado", label: devCopy.minesweeperGame },
  { name: "partida-termo", label: devCopy.termoGame },
] as const;
