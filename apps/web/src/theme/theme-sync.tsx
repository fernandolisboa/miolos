"use client";

import { useLayoutEffect } from "react";

import { applyThemeChoice, readThemeChoice } from "./theme";

// A 404 or 500 shell renders on the client, where the inline themeScript never runs.
export function ThemeSync() {
  useLayoutEffect(() => {
    applyThemeChoice(readThemeChoice());
  }, []);
  return null;
}
