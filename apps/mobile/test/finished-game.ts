import type { CompletionResponse } from "@miolos/core";
import type { BinairoPlayRecord } from "@miolos/play/play/play-record";

import { reply } from "./api";

export const finishedGame: BinairoPlayRecord = {
  v: 1,
  game: "binairo",
  date: "2026-12-24",
  entries: Array.from({ length: 64 }, () => null),
  grid: Array.from({ length: 64 }, (_, index) => (index % 2 === 0 ? 0 : 1)),
  elapsedMs: 1_000,
  hintsUsed: 0,
  concluded: true,
  pendingSync: true,
  syncOutcome: "pending",
};

const answer: CompletionResponse = {
  game: "binairo",
  date: finishedGame.date,
  outcome: "won",
  onTime: true,
  recorded: true,
  elapsedMs: 1_000,
  hintsUsed: 0,
};

export const recorded = () => reply(200, answer);
