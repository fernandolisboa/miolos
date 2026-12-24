import { describe, expect, it, vi } from "vitest";

import { installPlatform, platform, type Platform } from "../src/platform";
import {
  playRecordsWritable,
  readPlayRecord,
  writePlayRecord,
} from "../src/play/play-record";
import { flushPendingCompletions } from "../src/play/sync";
import {
  hasStoredSettings,
  readSettings,
  settingsFrom,
  writeSettings,
} from "../src/settings/settings";
import { solvedBinairoRecord } from "./binairo-day";

describe("the platform before anything installs one", () => {
  it("T-PLAY-S1: has no store and no server, reports itself visible and never calls back", async () => {
    const { storage, http, lifecycle } = platform();
    const listener = vi.fn();

    expect(storage.open()).toBeUndefined();
    expect(http.baseUrl()).toBeUndefined();
    await expect(http.send("https://api.example.test")).rejects.toThrow(
      "no platform is installed",
    );
    expect(lifecycle.isVisible()).toBe(true);
    expect(lifecycle.isOnline()).toBe(true);
    storage.onExternalChange(listener)();
    lifecycle.listen("focus", listener)();
    expect(listener).not.toHaveBeenCalled();
  });

  it("T-PLAY-S1a: reads come back empty and writes are dropped, without a throw", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const record = solvedBinairoRecord();

    expect(playRecordsWritable()).toBe(false);
    writePlayRecord(record);
    writeSettings({ ...settingsFrom({}), showClock: false });
    expect(readPlayRecord("binairo", record.date)).toBeUndefined();
    expect(hasStoredSettings()).toBe(false);
    expect(readSettings()).toEqual(settingsFrom({}));

    await flushPendingCompletions(record);
    expect(errors.mock.calls).toEqual([
      [
        "NEXT_PUBLIC_API_URL is unset: the completion sync cannot run, results stay queued on this device",
      ],
    ]);
    errors.mockRestore();
  });
});

describe("installPlatform", () => {
  it("T-PLAY-S2: hands every reader the installed platform", () => {
    const inert = platform();
    const installed: Platform = { ...inert, runtime: { randomSeed: () => 7 } };

    installPlatform(installed);

    expect(platform()).toBe(installed);
    installPlatform(inert);
  });
});
