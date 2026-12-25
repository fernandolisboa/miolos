import { accentKey, type Accent } from "@miolos/ui/accents";
import { dark, dotTexture, light, type Palette } from "@miolos/ui/tokens";
import { Appearance, processColor, useColorScheme } from "react-native";

export function useTheme() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return {
    scheme,
    palette: scheme === "dark" ? dark : light,
    dot: dotTexture.color[scheme],
  } as const;
}

export function alpha(hex: string, opacity: number): string {
  const byte = Math.round(opacity * 255);
  return `${hex}${byte.toString(16).padStart(2, "0").toUpperCase()}`;
}

function channels(color: string): readonly number[] {
  const argb = Number(processColor(color));
  return [16, 8, 0].map((shift) => (argb >> shift) & 0xff);
}

export function mix(top: string, base: string, share: number): string {
  const under = channels(base);
  const bytes = channels(top).map((channel, at) =>
    Math.round(channel * share + under[at]! * (1 - share))
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${bytes.join("").toUpperCase()}`;
}

export function accentTint(
  palette: Palette,
  accent: Accent,
  opacity: number,
): string {
  return alpha(palette[accentKey[accent]], opacity);
}

export type ThemeChoice = "system" | "light" | "dark";

// React Native cannot be asked which override is in force, only what it resolves to.
let choice: ThemeChoice = "system";

export function getThemeChoice(): ThemeChoice {
  return choice;
}

export function setThemeChoice(next: ThemeChoice): void {
  choice = next;
  Appearance.setColorScheme(next === "system" ? "auto" : next);
}
