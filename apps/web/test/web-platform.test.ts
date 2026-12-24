import { describe, expect, it, vi } from "vitest";

describe("the browser's platform is installed before anything hydrates (T-WEB-S1154)", () => {
  it("instrumentation-client.ts, which Next runs first, installs the web platform", async () => {
    vi.resetModules();
    const { installPlatform, platform } = await import("@miolos/play/platform");
    const { webPlatform } = await import("../src/platform/web-platform");
    installPlatform({ ...webPlatform });
    expect(platform()).not.toBe(webPlatform);

    await import("../instrumentation-client");

    expect(platform()).toBe(webPlatform);
  });
});
