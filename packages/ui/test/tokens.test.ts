import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderTokensCss } from "../scripts/render-tokens-css.ts";
import { dark, light, typography } from "../src/tokens";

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

  it("T-UI-S473: every text style is in rem, so it grows with the reader's text", () => {
    const sizes = [
      ...renderTokensCss().matchAll(/--text-[\w-]+: \d+ (\S+?)\//g),
    ];
    expect(sizes).toHaveLength(Object.keys(typography).length);
    for (const [, size] of sizes) {
      expect(size).toMatch(/^[\d.]+rem$/);
    }
  });

  it("T-UI-S453: a dark block is quieter than the letters and still a block", () => {
    const block = contrast(dark.cellBlock, dark.paperDesk);
    expect(block).toBeGreaterThan(1.5);
    expect(block).toBeLessThan(contrast(dark.ink, dark.paperDesk) / 4);
    expect(light.cellBlock).toBe(light.ink);
  });
});

function contrast(first: string, second: string): number {
  const [high, low] = [first, second].map(luminance).sort((a, b) => b - a);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
