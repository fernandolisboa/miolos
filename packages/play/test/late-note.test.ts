import { describe, expect, it } from "vitest";

import { lateNote } from "../src/archive/late-note";
import { messages } from "../src/i18n";
import type { PlayRecord } from "../src/play/play-record";

const { pending, notStored, late } = messages.archive.result;

const noted = (concluded: boolean, refused = false) =>
  lateNote(
    {
      hydrated: true,
      refused,
      record: {
        concluded,
        pendingSync: false,
        syncOutcome: concluded ? "recorded" : "pending",
      } as PlayRecord,
    },
    false,
  );

describe("the late result's sentence", () => {
  it("T-PLAY-S1460 waits for the stored game to conclude, and says when the device refused it", () => {
    expect(noted(false)).toBe(pending);
    expect(noted(false, true)).toBe(notStored);
    expect(noted(true)).toBe(late);
  });
});
