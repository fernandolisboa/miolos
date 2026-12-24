import { installPlatform } from "@miolos/play/platform";
import { readSettings } from "@miolos/play/settings/settings";

import { nativePlatform } from "./native-platform";

let openMs = 0;

export function startPlatform(): void {
  installPlatform(nativePlatform);
  // The first read opens SQLite, which would otherwise happen inside a render.
  const at = performance.now();
  readSettings();
  openMs = performance.now() - at;
}

export const storageOpenMs = (): number => openMs;
