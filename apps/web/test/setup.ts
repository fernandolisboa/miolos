import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// A plain install here would be lost the first time a test calls vi.resetModules().
vi.mock("@miolos/play/platform", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@miolos/play/platform")>();
  const { webPlatform } = await import("../src/platform/web-platform");
  actual.installPlatform(webPlatform);
  return actual;
});

afterEach(() => {
  cleanup();
});
