import { describe, expect, it, vi } from "vitest";

import { installPlatform, platform, type Platform } from "../src/platform";

describe("the platform before anything installs one (T-PLAY-S1)", () => {
  it("has no store and no server, reports itself visible and never calls back", async () => {
    const { storage, http, lifecycle } = platform();
    const listener = vi.fn();

    expect(storage.open()).toBeUndefined();
    expect(http.baseUrl()).toBeUndefined();
    await expect(http.send("https://api.example.test")).rejects.toThrow(
      "no platform is installed",
    );
    expect(lifecycle.isVisible()).toBe(true);
    storage.onExternalChange(listener)();
    lifecycle.listen("focus", listener)();
    expect(listener).not.toHaveBeenCalled();
  });

  it("hands every reader the installed platform", () => {
    const inert = platform();
    const installed: Platform = { ...inert, runtime: { randomSeed: () => 7 } };

    installPlatform(installed);

    expect(platform()).toBe(installed);
    installPlatform(inert);
  });
});
