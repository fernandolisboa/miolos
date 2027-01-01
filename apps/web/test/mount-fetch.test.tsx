import { useMountFetch } from "@miolos/play/api/use-mount-fetch";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLAY_SRC, webCodeOf, webSources } from "./ts-source";

const VALUE = { settled: true };

const bootstrapMock = vi.hoisted(() => ({
  ensureSession: vi.fn<() => Promise<void>>(() => Promise.resolve()),
}));
vi.mock("@miolos/play/session/bootstrap", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@miolos/play/session/bootstrap")>();
  return { ...actual, ensureSession: bootstrapMock.ensureSession };
});

beforeEach(() => {
  bootstrapMock.ensureSession.mockReset();
  bootstrapMock.ensureSession.mockImplementation(() => Promise.resolve());
});

const DECLARING_MODULE = `${PLAY_SRC}/api/use-mount-fetch.ts`;

describe("no caller can make useMountFetch refetch (T-WEB-S353)", () => {
  it("freezes both arguments at mount — inline arrows, an aliased import, and a changing prop all buy exactly one read", async () => {
    let reads = 0;
    const { useMountFetch: useRead } =
      await import("@miolos/play/api/use-mount-fetch");
    const { rerender } = renderHook(
      ({ id }: { id: string }) =>
        useRead(
          () => {
            reads += 1;
            return Promise.resolve(id);
          },
          () => id !== "",
        ),
      { initialProps: { id: "a" } },
    );
    for (let i = 0; i < 20; i += 1) {
      rerender({ id: `a${i}` });
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    }
    expect(reads).toBe(1);
  });
});

describe("the mint-first mount fetch has ONE owner (T-WEB-S351)", () => {
  it("`ensureSession` is named in code by exactly seven modules — the declarer, the bootstrap island, the two write paths, the day-truth store, the settings sync and this hook", () => {
    const naming = webSources().filter((sourcePath) =>
      webCodeOf(sourcePath).includes("ensureSession"),
    );

    expect([...naming].sort()).toEqual([
      `${PLAY_SRC}/api/use-mount-fetch.ts`,
      `${PLAY_SRC}/day/day-truth.ts`,
      `${PLAY_SRC}/play/sync.ts`,
      `${PLAY_SRC}/session/bootstrap.ts`,
      `${PLAY_SRC}/settings/account-sync.ts`,
      `${PLAY_SRC}/termo/guess-client.ts`,
      "src/components/session-bootstrap.tsx",
    ]);
  });
});

describe("one mount, one read — and no call site can make it refetch (T-WEB-S352)", () => {
  it("re-rendering re-runs neither the mint nor the fetch", async () => {
    const fetcher = vi.fn(() => Promise.resolve(VALUE));
    const enabled = () => true;

    const { result, rerender } = renderHook(() =>
      useMountFetch(fetcher, enabled),
    );
    await waitFor(() => {
      expect(result.current).toEqual(VALUE);
    });

    rerender();
    rerender();

    await waitFor(() => {
      expect(result.current).toEqual(VALUE);
    });
    expect(bootstrapMock.ensureSession).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("reads nothing while not ready, once after, and never again (T-WEB-S2564)", async () => {
    const fetcher = vi.fn(() => Promise.resolve(VALUE));
    const { result, rerender } = renderHook(
      ({ ready }) => useMountFetch(fetcher, undefined, ready),
      { initialProps: { ready: false } },
    );
    await act(() => Promise.resolve());
    expect(bootstrapMock.ensureSession).not.toHaveBeenCalled();
    expect(result.current).toBeUndefined();

    rerender({ ready: true });
    await waitFor(() => {
      expect(result.current).toEqual(VALUE);
    });
    rerender({ ready: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("every call site passes bare identifiers, so `[fetcher, enabled]` is stable by construction", () => {
    const call = /useMountFetch\s*(?:<[^>]*>)?\s*\(([^)]*)\)/g;
    const sites = webSources()
      .filter((sourcePath) => sourcePath !== DECLARING_MODULE)
      .flatMap((sourcePath) =>
        [...webCodeOf(sourcePath).matchAll(call)].map((match) => ({
          sourcePath,
          args: (match[1] ?? "")
            .split(",")
            .map((argument) => argument.trim())
            .filter((argument) => argument !== ""),
        })),
      );

    expect(sites.map((site) => site.sourcePath).sort()).toEqual([
      `${PLAY_SRC}/account/use-account-email.ts`,
      `${PLAY_SRC}/account/use-has-account.ts`,
      `${PLAY_SRC}/account/use-telemetry-sending.ts`,
      `${PLAY_SRC}/api/use-fetched-free-hints.ts`,
      `${PLAY_SRC}/medals/use-medals.ts`,
      `${PLAY_SRC}/onboarding/use-onboarding-state.ts`,
      `${PLAY_SRC}/stats/use-full-days.ts`,
      `${PLAY_SRC}/stats/use-stats-calendar.ts`,
      `${PLAY_SRC}/stats/use-stats.ts`,
      `${PLAY_SRC}/streak/use-streak.ts`,
      "app/admin/admin-config-section.tsx",
      "app/ajustes/google-section.tsx",
      "src/attach/use-attach-state.ts",
      "src/push/use-push-state.ts",
    ]);
    for (const site of sites) {
      for (const argument of site.args) {
        expect.soft(argument, site.sourcePath).toMatch(/^[A-Za-z_$][\w$]*$/);
      }
    }
  });
});

describe("both failure directions settle to the honest `null` (T-WEB-S353)", () => {
  it("a rejecting fetcher and a rejecting mint each land on null, and a failed mint issues no read", async () => {
    const rejecting = vi.fn(() => Promise.reject(new Error("network")));
    const { result } = renderHook(() => useMountFetch(rejecting));
    await waitFor(() => {
      expect(result.current).toBeNull();
    });

    bootstrapMock.ensureSession.mockRejectedValue(new Error("mint"));
    const afterFailedMint = vi.fn(() => Promise.resolve(VALUE));
    const second = renderHook(() => useMountFetch(afterFailedMint));
    await waitFor(() => {
      expect(second.result.current).toBeNull();
    });
    expect(afterFailedMint).not.toHaveBeenCalled();
  });
});
