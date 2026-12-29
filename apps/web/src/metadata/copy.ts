import type { Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";

import { wordmarkTitle } from "./wordmark-title";

const daily = (what: string) =>
  `${what} por dia, igual para todo mundo. Grátis e sem cadastro.`;

const dailyDescriptions: Record<Game, string> = {
  termo: daily("Um Termo novo"),
  crossword: daily("Uma Cruzadinha nova"),
  sudoku: daily("Um Sudoku novo"),
  nonogram: daily("Um Nonogram novo"),
  binairo: daily("Um Binairo novo"),
  queens: daily("Um tabuleiro novo de Rainhas"),
  minesweeper: daily("Um Campo Minado novo"),
};

export const metadataCopy = {
  daily: (game: Game) => ({
    title: wordmarkTitle(`${messages.games[game].name} do dia`),
    description: dailyDescriptions[game],
  }),
  result: (game: Game) => ({
    title: wordmarkTitle(`Resultado: ${messages.games[game].name} do dia`),
    description: dailyDescriptions[game],
  }),
  freePlayTitle: (game: Game) =>
    wordmarkTitle(`${messages.games[game].name} no modo livre`),
  statsDescription: "Suas sequências, tempos e medalhas no Miolos.",
};
