import { describe, expect, it } from "vitest";

import { goldenChecks } from "../../src/golden/index";

describe("the golden table", () => {
  it("names every check once", () => {
    const names = goldenChecks.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(goldenChecks)("$name", ({ run, expected }) => {
    expect(run()).toBe(expected);
  });
});
