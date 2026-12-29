import type { Game } from "@miolos/core";
import { freePlayRoutes, messages } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { metadataCopy } from "../metadata/copy";

export function freePlayDescription(game: Game): string {
  return (
    messages.freePlay.descriptions[game] ?? messages.games[game].description
  );
}

export function freePlayMetadata(game: Game): Metadata {
  return {
    title: metadataCopy.freePlayTitle(game),
    description: freePlayDescription(game),
    alternates: { canonical: freePlayRoutes[game] },
  };
}
