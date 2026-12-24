import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderTokensCss } from "../scripts/render-tokens-css.ts";
import { dark, light } from "../src/tokens";

describe("the design tokens", () => {
  it("T-UI-S1: tokens.css is the generator's output, byte for byte", () => {
    const committed = readFileSync(
      new URL("../tokens.css", import.meta.url),
      "utf8",
    );
    expect(renderTokensCss()).toBe(committed);
  });

  it("T-UI-S2: both palettes name the same colours", () => {
    expect(Object.keys(dark)).toEqual(Object.keys(light));
  });
});
