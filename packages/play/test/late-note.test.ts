import { describe, expect, it } from "vitest";

import { lateNote } from "../src/archive/late-note";
import { messages } from "../src/i18n";
import type { PlayRecord } from "../src/play/play-record";

const { notStored, late } = messages.archive.result;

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
  it("T-PLAY-S1460 says this device kept nothing while the stored game is not concluded", () => {
    expect(noted(false)).toBe(notStored);
    expect(noted(true)).toBe(late);
  });
});
