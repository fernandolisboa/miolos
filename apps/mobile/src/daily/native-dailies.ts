import type { Game } from "@miolos/core";
import { DAY_GAMES } from "@miolos/play/play/day-games";

export const NATIVE_DAILIES: readonly Game[] = DAY_GAMES.filter(
  (game) => game !== "termo",
);
