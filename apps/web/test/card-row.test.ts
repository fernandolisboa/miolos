import { describe, expect, it } from "vitest";

import { bodyOf, decl, stylesheet } from "./css-source";

const shared = stylesheet("src/hub/card-row.module.css");
const COMPOSES = "../src/hub/card-row.module.css";
const PAGES = [
  ["app/page.module.css", ".gameTitle"],
  ["app/modo-livre/page.module.css", ".cardTitle"],
] as const;

function rules(css: string): [string, string][] {
  return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((match) => [
    (match[1] ?? "").trim(),
    match[2] ?? "",
  ]);
}

function subject(selector: string): string {
  let bare = selector;
  while (/\([^()]*\)/.test(bare)) {
    bare = bare.replace(/\([^()]*\)/g, "");
  }
  return (
    bare
      .trim()
      .split(/[\s>+~]+/)
      .at(-1) ?? ""
  );
}

function declared(css: string, className: string): Set<string> {
  const properties = new Set<string>();
  for (const [selectors, body] of rules(css)) {
    const applies = selectors.split(",").some((selector) => {
      const last = subject(selector);
      return (
        last.startsWith(className) &&
        !/^[\w-]/.test(last.slice(className.length)) &&
        !last.includes("[hidden]")
      );
    });
    if (!applies) {
      continue;
    }
    for (const [, property] of body.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)) {
      properties.add(property ?? "");
    }
  }
  properties.delete("composes");
  return properties;
}

describe("Hoje and Modo livre compose one row rule (T-WEB-S2665)", () => {
  it.each(PAGES)(
    "%s composes the row, the slot and the name",
    (sheet, title) => {
      const css = stylesheet(sheet);
      for (const [selector, name] of [
        [".games", "row"],
        [".card", "slot"],
        [title, "name"],
      ] as const) {
        expect(decl(bodyOf(css, selector), "composes"), selector).toBe(
          `${name} from "${sheet === "app/page.module.css" ? COMPOSES : `../${COMPOSES}`}"`,
        );
      }
    },
  );
});

describe("the shared rule does not depend on stylesheet order (T-WEB-S2666)", () => {
  it.each(PAGES)(
    "%s redeclares nothing the shared sheet declares for the same element",
    (sheet, title) => {
      const css = stylesheet(sheet);
      for (const [mine, theirs] of [
        [".row", ".games"],
        [".slot", ".card"],
        [".name", title],
      ] as const) {
        const owned = declared(shared, mine);
        expect(owned.size, mine).toBeGreaterThan(0);
        const page = declared(css, theirs);
        expect(
          [...page].filter((property) => owned.has(property)),
          theirs,
        ).toEqual([]);
      }
    },
  );
});
