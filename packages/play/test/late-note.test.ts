import { describe, expect, it } from "vitest";

import { lateNote } from "../src/archive/late-note";
import { messages } from "../src/i18n";
import type { PlayRecord } from "../src/play/play-record";

const { pending, late } = messages.archive.result;

const noted = (concluded: boolean) =>
  lateNote(
    {
      hydrated: true,
      record: {
        concluded,
        pendingSync: false,
        syncOutcome: concluded ? "recorded" : "pending",
      } as PlayRecord,
    },
    false,
  );

describe("the late result's sentence", () => {
  it("T-PLAY-S1460 says nothing was sent until the stored game is concluded", () => {
    expect(noted(false)).toBe(pending);
    expect(noted(true)).toBe(late);
  });
});
