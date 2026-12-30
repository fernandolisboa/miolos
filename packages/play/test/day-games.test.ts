import { GAMES } from "@miolos/core";
import { describe, expect, it } from "vitest";

import { DAY_GAMES } from "../src/play/day-games";

describe("the order every list of games follows (T-PLAY-S1640)", () => {
  it("leaves no game out: a list that follows it cannot hide one", () => {
    expect([...DAY_GAMES].sort()).toEqual([...GAMES].sort());
  });
});
