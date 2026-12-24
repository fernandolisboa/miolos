import { useEndingGlow } from "@miolos/play/play/ending";
import { readSettings, writeSettings } from "@miolos/play/settings/settings";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

const WON = { over: true, won: true, motion: true };

beforeEach(() => {
  window.localStorage.clear();
});

describe("when a finished board glows (T-PLAY-S733)", () => {
  it("glows on a win until it is told to finish, and again on the next win", () => {
    const { result, rerender } = renderHook(useEndingGlow, {
      initialProps: { ...WON, over: false },
    });
    expect(result.current.glowing).toBe(false);

    rerender(WON);
    expect(result.current.glowing).toBe(true);
    act(() => {
      result.current.finish();
    });
    expect(result.current.glowing).toBe(false);

    rerender({ ...WON, over: false });
    rerender(WON);
    expect(result.current.glowing).toBe(true);
  });

  it.each([
    ["a loss", { ...WON, won: false }],
    ["reduced motion", { ...WON, motion: false }],
  ])("never glows on %s", (_name, input) => {
    expect(renderHook(() => useEndingGlow(input)).result.current.glowing).toBe(
      false,
    );
  });

  it("never glows when the player turned the animation off", () => {
    writeSettings({ ...readSettings(), endAnimation: false });

    expect(renderHook(() => useEndingGlow(WON)).result.current.glowing).toBe(
      false,
    );
  });
});
