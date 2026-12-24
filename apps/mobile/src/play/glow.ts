import { accentKey, inkOnAccent, type Accent } from "@miolos/ui/accents";
import { durations, type Palette } from "@miolos/ui/tokens";

export const GLOW_MS = durations.slow * 2;

export function glow(palette: Palette, accent: Accent, delay: number) {
  const timing = {
    animationDuration: GLOW_MS,
    animationDelay: delay,
    animationTimingFunction: "ease-in-out",
  } as const;
  return {
    face: {
      ...timing,
      animationName: {
        "40%": { backgroundColor: palette[accentKey[accent]] },
      },
    },
    ink: {
      ...timing,
      animationName: { "40%": { color: palette[inkOnAccent[accent]] } },
    },
  };
}
