import { describe, expect, it } from "vitest";

import {
  APP_HEADER,
  appStatusResponseSchema,
  appVersionSchema,
  formatAppHeader,
  isOlderAppVersion,
  parseAppHeader,
} from "../src/index";

describe("the app names itself in one header (ADR-0168)", () => {
  it("T-CORE-S383: what an app formats the server parses back, and anything else is undefined", () => {
    expect(APP_HEADER).toBe("X-Miolos-App");
    const app = { platform: "ios", version: "1.4.0" } as const;
    expect(formatAppHeader(app)).toBe("ios/1.4.0");
    for (const client of [
      app,
      { platform: "android", version: "10.0.9999" },
    ] as const) {
      expect(parseAppHeader(formatAppHeader(client))).toEqual(client);
    }
    for (const bad of [
      null,
      "",
      "ios",
      "ios/",
      "/1.4.0",
      "web/1.4.0",
      "IOS/1.4.0",
      "ios 1.4.0",
      "ios/1.4.0/x",
      "ios/1.4.0/",
      "ios/1.4",
    ]) {
      expect(parseAppHeader(bad), String(bad)).toBeUndefined();
    }
  });

  it("T-CORE-S383: a version is three bounded numbers with no leading zero", () => {
    for (const good of ["0.0.0", "1.10.0", "9999.9999.9999"]) {
      expect(appVersionSchema.parse(good)).toBe(good);
    }
    for (const bad of [
      "1.4",
      "1.4.0.1",
      "01.4.0",
      "1.04.0",
      "1.4.00",
      "10000.0.0",
      "1.4.0-beta",
      "v1.4.0",
      " 1.4.0",
      "1.4.0\n",
      "-1.4.0",
      "",
      1.4,
    ]) {
      expect(appVersionSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it("T-CORE-S383: versions compare as numbers, part by part", () => {
    for (const [older, newer] of [
      ["1.9.0", "1.10.0"],
      ["1.4.9", "1.4.10"],
      ["1.99.99", "2.0.0"],
      ["0.0.0", "0.0.1"],
    ] as const) {
      expect(isOlderAppVersion(older, newer), `${older} < ${newer}`).toBe(true);
      expect(isOlderAppVersion(newer, older), `${newer} < ${older}`).toBe(
        false,
      );
      expect(isOlderAppVersion(older, older), older).toBe(false);
    }
  });

  it("T-CORE-S383: the status answer is one boolean and drops an unknown key", () => {
    expect(
      appStatusResponseSchema.parse({ updateRequired: true, storeUrl: "x" }),
    ).toStrictEqual({ updateRequired: true });
    for (const bad of [{}, { updateRequired: "true" }]) {
      expect(appStatusResponseSchema.safeParse(bad).success).toBe(false);
    }
  });
});
