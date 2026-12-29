import type { Game } from "@miolos/core";
import { freePlayDescription } from "@miolos/play/free-play/description";
import { freePlayRoutes } from "@miolos/play/i18n";
import type { Metadata } from "next";

import { metadataCopy } from "../metadata/copy";

export function freePlayMetadata(game: Game): Metadata {
  return {
    title: metadataCopy.freePlayTitle(game),
    description: freePlayDescription(game),
    alternates: { canonical: freePlayRoutes[game] },
  };
}
