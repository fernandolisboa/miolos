import { platform } from "@miolos/play/platform";
import { safely } from "@miolos/play/safely";

import { setHaptics } from "../play/haptics";
import { setThemeChoice, type ThemeChoice } from "../theme";

const THEME = "miolos-theme";
const HAPTICS = "miolos-haptics";

const stored = (key: string): string | null =>
  safely(() => platform().storage.open()?.getItem(key) ?? null, null);

function store(key: string, value: string | null): void {
  safely(() => {
    if (value === null) {
      platform().storage.open()?.removeItem(key);
    } else {
      platform().storage.open()?.setItem(key, value);
    }
  }, undefined);
}

export function readThemeChoice(): ThemeChoice {
  const value = stored(THEME);
  return value === "light" || value === "dark" ? value : "system";
}

export const readHaptics = (): boolean => stored(HAPTICS) !== "off";

export function chooseTheme(choice: ThemeChoice): void {
  store(THEME, choice === "system" ? null : choice);
  setThemeChoice(choice);
}

export function chooseHaptics(on: boolean): void {
  store(HAPTICS, on ? null : "off");
  setHaptics(on);
}

export function applyDeviceChoices(): void {
  setThemeChoice(readThemeChoice());
  setHaptics(readHaptics());
}
