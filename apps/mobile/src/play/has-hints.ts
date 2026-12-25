import type { Game } from "@miolos/core";

const HINTLESS: readonly Game[] = ["termo", "minesweeper"];

export const hasHints = (game: Game): boolean => !HINTLESS.includes(game);
