import { messages } from "@miolos/play/i18n";

import { CARD_HEIGHT, CARD_WIDTH } from "../../src/og/card";
import { ogCopy } from "../../src/og/copy";
import { dailyCardHandler } from "../../src/og/handlers";

export const dynamic = "force-dynamic";
export const size = { width: CARD_WIDTH, height: CARD_HEIGHT };
export const contentType = "image/png";

export const alt = ogCopy.altGame(messages.games.minesweeper.name);

export default async function Image() {
  return dailyCardHandler("minesweeper");
}
