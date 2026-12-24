import { describe, expect, it } from "vitest";

import {
  attachConfirmResponseSchema,
  nativeAttachConfirmResponseSchema,
  nativeSessionResponseSchema,
} from "../src/index";

const sessionToken = "Ab_-".repeat(10) + "xyz";
const session = {
  userId: "3f8e9a2c-1b4d-4e6f-8a9b-0c1d2e3f4a5b",
  created: true,
};

describe("the responses that carry a session token", () => {
  it("T-CORE-S240: both native schemas require a well-formed token, and the web's confirm schema refuses one", () => {
    expect(
      nativeSessionResponseSchema.parse({ ...session, sessionToken }),
    ).toEqual({ ...session, sessionToken });
    expect(
      nativeAttachConfirmResponseSchema.parse({ merged: true, sessionToken }),
    ).toEqual({ merged: true, sessionToken });

    for (const bad of [
      {},
      { sessionToken: "" },
      { sessionToken: sessionToken.slice(1) },
      { sessionToken: `${sessionToken}A` },
      { sessionToken: `${sessionToken.slice(1)}=` },
    ]) {
      const label = JSON.stringify(bad);
      expect(
        nativeSessionResponseSchema.safeParse({ ...session, ...bad }).success,
        label,
      ).toBe(false);
      expect(
        nativeAttachConfirmResponseSchema.safeParse({ merged: true, ...bad })
          .success,
        label,
      ).toBe(false);
    }

    expect(
      attachConfirmResponseSchema.safeParse({ merged: true, sessionToken })
        .success,
    ).toBe(false);
  });
});
