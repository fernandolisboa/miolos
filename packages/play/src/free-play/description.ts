import type { Game } from "@miolos/core";

import { messages } from "../i18n";

export function freePlayDescription(game: Game): string {
  return (
    messages.freePlay.descriptions[game] ?? messages.games[game].description
  );
}
