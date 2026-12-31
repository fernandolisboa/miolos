import { describe, expect, it } from "vitest";

import { bodyOf, decl, stylesheet } from "./css-source";

const css = stylesheet("app/page.module.css");

const rules = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(
  ([, selector = "", body = ""]) => ({
    selector: selector.trim(),
    properties: body
      .split(";")
      .map((declaration) => declaration.split(":")[0]?.trim() ?? "")
      .filter(Boolean),
  }),
);

function selectorsDeclaring(selector: RegExp, property: RegExp): string[] {
  return rules
    .filter(
      (rule) =>
        selector.test(rule.selector) &&
        rule.properties.some((name) => property.test(name)),
    )
    .map((rule) => rule.selector);
}

describe("the hub's two doors sit side by side at every width (T-WEB-S307)", () => {
  it("lays the doors out as two equal grid columns", () => {
    const doors = bodyOf(css, ".doors");
    expect(decl(doors, "display")).toBe("grid");
    expect(
      decl(doors, "grid-template-columns"),
      "a bare 1fr track lets a long word push one door wider than the other",
    ).toBe("repeat(2, minmax(0, 1fr))");
  });

  it("redefines the doors' grid only in the large-text fold", () => {
    expect(
      selectorsDeclaring(
        /\.doors(?![\w-])|\bnav\b/,
        /^(display|grid|grid-template.*|grid-auto.*|flex.*|columns)$/,
      ),
    ).toEqual([".doors", ".doors"]);
    expect(
      decl(
        bodyOf(bodyOf(css, "@media (max-width: 19.5em)"), ".doors"),
        "grid-template-columns",
      ),
    ).toBe("minmax(0, 1fr)");
  });

  it("never places or sizes a door against the grid", () => {
    expect(
      selectorsDeclaring(
        /\.door(?![\w-])|\.doors\s*[\s>+~]/,
        /^(grid-(column|row|area).*|(min-)?(width|inline-size))$/,
      ),
    ).toEqual([]);
  });

  it("uses no nested rules, which the two checks above cannot read", () => {
    expect(
      rules
        .map((rule) => rule.selector)
        .filter(
          (selector) => selector.startsWith("@") || selector.includes("&"),
        ),
    ).toEqual([]);
  });
});

describe("a door keeps its ink under the global link hover (T-WEB-S1086)", () => {
  it("declares the hover colour outside every media query", () => {
    const hover = /^\.door:hover\s*\{([^}]*)\}/m.exec(css)?.[1] ?? "";
    expect(
      decl(hover, "color"),
      "without it, globals.css's a:hover paints the door title in --accent-app",
    ).toBe("var(--ink)");
  });
});
