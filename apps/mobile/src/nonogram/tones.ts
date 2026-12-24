import type { PictureTone } from "@miolos/games/colored-nonogram";
import type { Palette } from "@miolos/ui/tokens";

const upper = (tone: PictureTone) =>
  tone.toUpperCase() as Uppercase<PictureTone>;

export const toneFill = (palette: Palette, tone: PictureTone): string =>
  palette[`tone${upper(tone)}`];

export const toneInk = (palette: Palette, tone: PictureTone): string =>
  palette[`inkOnTone${upper(tone)}`];
