import { describe, expect, it } from "vitest";

import {
  defaultRemoteConfig,
  FREE_HINTS_PER_PUZZLE,
  HINTS_PER_PUZZLE_CEILING,
  hintsUsedSchema,
  isOlderAppVersion,
  remoteConfigField,
  remoteConfigSchema,
} from "../src/index";

describe("remoteConfigSchema", () => {
  it("defaults bufferDepth to 7 on an empty object", () => {
    expect(remoteConfigSchema.parse({})).toEqual({
      bufferDepth: 7,
      attachStreakThreshold: 5,
      pushOptInStreakThreshold: 3,
      freeHintsPerPuzzle: 3,
      termoAcceptsProfanity: false,
      minimumIosVersion: "0.0.0",
      minimumAndroidVersion: "0.0.0",
    });
    expect(defaultRemoteConfig).toEqual({
      bufferDepth: 7,
      attachStreakThreshold: 5,
      pushOptInStreakThreshold: 3,
      freeHintsPerPuzzle: 3,
      termoAcceptsProfanity: false,
      minimumIosVersion: "0.0.0",
      minimumAndroidVersion: "0.0.0",
    });
  });

  it("accepts an in-clamp override", () => {
    expect(remoteConfigSchema.parse({ bufferDepth: 3 })).toEqual({
      bufferDepth: 3,
      attachStreakThreshold: 5,
      pushOptInStreakThreshold: 3,
      freeHintsPerPuzzle: 3,
      termoAcceptsProfanity: false,
      minimumIosVersion: "0.0.0",
      minimumAndroidVersion: "0.0.0",
    });
  });

  it("rejects out-of-clamp and non-integer depths (loop bounds are never unclamped)", () => {
    expect(remoteConfigSchema.safeParse({ bufferDepth: 0 }).success).toBe(
      false,
    );
    expect(remoteConfigSchema.safeParse({ bufferDepth: 31 }).success).toBe(
      false,
    );
    expect(remoteConfigSchema.safeParse({ bufferDepth: 500 }).success).toBe(
      false,
    );
    expect(remoteConfigSchema.safeParse({ bufferDepth: 6.5 }).success).toBe(
      false,
    );
    expect(remoteConfigSchema.safeParse({ bufferDepth: "7" }).success).toBe(
      false,
    );
  });
});

describe("remoteConfigSchema.freeHintsPerPuzzle (ADR-0098)", () => {
  it("T-CORE-S180: defaults to FREE_HINTS_PER_PUZZLE, takes 1 to 9, nothing else", () => {
    expect(remoteConfigSchema.parse({}).freeHintsPerPuzzle).toBe(
      FREE_HINTS_PER_PUZZLE,
    );
    for (const value of [1, 9]) {
      expect(
        remoteConfigSchema.parse({ freeHintsPerPuzzle: value })
          .freeHintsPerPuzzle,
      ).toBe(value);
    }
    for (const bad of [0, 10, 2.5, "3"]) {
      expect(
        remoteConfigSchema.safeParse({ freeHintsPerPuzzle: bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it("T-CORE-S181: the key's maximum is the wire ceiling hintsUsedSchema enforces", () => {
    expect(remoteConfigField("freeHintsPerPuzzle").maxValue).toBe(
      HINTS_PER_PUZZLE_CEILING,
    );
    expect(hintsUsedSchema.maxValue).toBe(HINTS_PER_PUZZLE_CEILING);
  });
});

describe("remoteConfigSchema.termoAcceptsProfanity (ADR-0154)", () => {
  it("T-CORE-S217: defaults to false, takes either boolean, nothing else", () => {
    expect(remoteConfigSchema.parse({}).termoAcceptsProfanity).toBe(false);
    for (const value of [true, false]) {
      expect(
        remoteConfigSchema.parse({ termoAcceptsProfanity: value })
          .termoAcceptsProfanity,
      ).toBe(value);
    }
    for (const bad of [0, 1, "true", null]) {
      expect(
        remoteConfigSchema.safeParse({ termoAcceptsProfanity: bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });
});

describe("remoteConfigSchema's minimum app versions (ADR-0168)", () => {
  it("T-CORE-S384: each platform's minimum defaults to 0.0.0, which no version is older than, and takes only n.n.n", () => {
    for (const key of ["minimumIosVersion", "minimumAndroidVersion"] as const) {
      expect(defaultRemoteConfig[key]).toBe("0.0.0");
      expect(isOlderAppVersion("0.0.0", defaultRemoteConfig[key])).toBe(false);
      expect(remoteConfigSchema.parse({ [key]: "1.10.0" })[key]).toBe("1.10.0");
      for (const bad of ["1.10", "", 1, null]) {
        expect(
          remoteConfigSchema.safeParse({ [key]: bad }).success,
          JSON.stringify(bad),
        ).toBe(false);
      }
    }
  });
});
