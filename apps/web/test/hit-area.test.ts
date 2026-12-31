import { describe, expect, it } from "vitest";

import { bodyOf, decl, stylesheet } from "./css-source";

const HIT = 'target from "../components/hit-area.module.css"';
const HIT_SIBLING = 'target from "./hit-area.module.css"';
const HIT_FROM_APP = 'target from "../src/components/hit-area.module.css"';

const TARGETS: readonly (readonly [string, readonly string[], string])[] = [
  ["src/components/page-top-bar.module.css", [".back"], HIT_SIBLING],
  ["src/play/screen.module.css", [".back"], HIT],
  [
    "src/play/conclusion-view.module.css",
    [".back", ".cta", ".emptyCta", ".secondaryLink"],
    HIT,
  ],
  ["src/play/conclusion-lazy.module.css", [".back"], HIT],
  ["src/play/info-tip.module.css", [".button"], HIT],
  [
    "src/free-play/free-play.module.css",
    [".variantTrigger", ".quietLink"],
    HIT,
  ],
  [
    "src/components/notice-card.module.css",
    [".cta", ".secondary"],
    HIT_SIBLING,
  ],
  ["src/termo/termo-board.module.css", [".noticeRetry"], HIT],
  ["app/page.module.css", [".cta", ".done"], HIT_FROM_APP],
];

describe("the shared hit area is an overlay that grows only a short axis (T-WEB-S2667)", () => {
  const css = stylesheet("src/components/hit-area.module.css");

  it("insets each side by half of what the axis lacks, and never pulls in", () => {
    expect(decl(bodyOf(css, ".target"), "position")).toBe("relative");
    const overlay = bodyOf(css, ".target::before");
    expect(decl(overlay, "content")).toBe('""');
    expect(decl(overlay, "position")).toBe("absolute");
    expect(decl(overlay, "inset")).toBe(
      "min(0px, (100% - var(--touch-target-min)) / 2)",
    );
  });
});

describe("every short chrome control composes the hit area (T-WEB-S2668)", () => {
  it.each(TARGETS)("%s composes it", (sheet, selectors, composes) => {
    const css = stylesheet(sheet);
    for (const selector of selectors) {
      const body = bodyOf(css, selector);
      expect(decl(body, "composes"), selector).toBe(composes);
      expect(decl(body, "position"), selector).toBeUndefined();
      expect(css, selector).not.toContain(`${selector}::before`);
    }
  });

  it("is never composed on the hint, which carries its own pseudo-elements", () => {
    const css = stylesheet("src/play/screen.module.css");
    expect(decl(bodyOf(css, ".hint"), "composes")).toBeUndefined();
  });
});

describe("the controls with a neighbour in the way take their own rules (T-WEB-S2669)", () => {
  it("grows Desfazer and Refazer outward, away from each other, where they are 40px wide", () => {
    const narrow = bodyOf(
      stylesheet("src/play/undo-control.module.css"),
      "@media (max-width: 24.3125em)",
    );
    expect(decl(bodyOf(narrow, ".control::before"), "content")).toBe('""');
    expect(decl(bodyOf(narrow, ".control::before"), "position")).toBe(
      "absolute",
    );
    expect(decl(bodyOf(narrow, ".control::before"), "inset")).toBe(
      "0 0 0 -4px",
    );
    expect(decl(bodyOf(narrow, ".control + .control::before"), "inset")).toBe(
      "0 -4px 0 0",
    );
    expect(decl(bodyOf(narrow, ".pair"), "margin-right")).toBe(
      "var(--space-1)",
    );
  });

  it("stacks the variant trigger above the board section under the desktop bar", () => {
    const css = stylesheet("src/free-play/free-play.module.css");
    expect(decl(bodyOf(css, ".variantTrigger"), "z-index")).toBe("1");
  });

  it("stacks the rules (i) above the board, which would otherwise take the lower edge of its tap", () => {
    const column = bodyOf(
      stylesheet("src/play/screen.module.css"),
      "@media (max-width: 63.9375em)",
    );
    const toggle = bodyOf(column, ".rulesToggle");
    expect(decl(toggle, "position")).toBe("relative");
    expect(decl(toggle, "z-index")).toBe("1");
  });
});

describe("a Cruzadinha clue row is a touch target on a coarse pointer (T-WEB-S2670)", () => {
  it("raises the row's height rather than overlaying its neighbour", () => {
    const coarse = bodyOf(
      stylesheet("src/crossword/clues.module.css"),
      "@media (pointer: coarse)",
    );
    expect(decl(bodyOf(coarse, ".list"), "gap")).toBe("0");
    expect(decl(bodyOf(coarse, ".item"), "min-height")).toBe(
      "var(--touch-target-min)",
    );
  });
});
