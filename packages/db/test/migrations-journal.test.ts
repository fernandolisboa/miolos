import { readFile } from "node:fs/promises";

import { expect, it } from "vitest";

it("T-DB-S444: the journal's idx is contiguous from 0 and `when` strictly increases", async () => {
  const journal = JSON.parse(
    await readFile(
      new URL("../migrations/meta/_journal.json", import.meta.url),
      "utf8",
    ),
  ) as { entries: { idx: number; when: number }[] };

  expect(journal.entries.length).toBeGreaterThan(0);
  expect(journal.entries.map(({ idx }) => idx)).toEqual(
    journal.entries.map((_, position) => position),
  );
  const whens = journal.entries.map(({ when }) => when);
  expect(whens).toEqual([...new Set(whens)].sort((a, b) => a - b));
});
