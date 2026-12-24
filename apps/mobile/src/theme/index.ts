import { accentKey, type Accent } from "@miolos/ui/accents";
import { dark, dotTexture, light, type Palette } from "@miolos/ui/tokens";
import { Appearance, useColorScheme } from "react-native";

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
