import { messages } from "@miolos/play/i18n";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HubStreak } from "../app/hub-streak";
import { jsonResponse, stubFetch } from "./fetch-stub";

const bootstrapMock = vi.hoisted(() => ({
  ensureSession: vi.fn<() => Promise<void>>(() => Promise.resolve()),
}));
vi.mock("@miolos/play/session/bootstrap", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@miolos/play/session/bootstrap")>();
  return { ...actual, ensureSession: bootstrapMock.ensureSession };
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function expectNoNumber(): void {
  const stamp = screen.getByText(messages.hoje.streak.label).parentElement;
  expect(stamp?.textContent).toBe(`\u00A0${messages.hoje.streak.label}`);
  expect(stamp).toHaveAttribute("aria-hidden", "true");
  expect(stamp).not.toHaveAttribute("aria-label");
  expect(stamp).not.toHaveAttribute("role");
}

describe("HubStreak (T-WEB-S125)", () => {
  it("draws and announces no number before /streak answers, a 0 least of all", () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => undefined));
    vi.stubGlobal("fetch", fetchMock);

    render(<HubStreak />);

    expectNoNumber();
  });

  it("hydrates the server value in: numeral and aria both move to 12", async () => {
    stubFetch(() =>
      jsonResponse(200, { date: "2026-07-31", streak: 12, todayCounts: true }),
    );

    render(<HubStreak />);

    const stamp = await screen.findByLabelText(messages.hoje.streak.aria(12));
    expect(stamp).toHaveTextContent("12");
    expect(screen.getByText(messages.hoje.streak.label)).toBeInTheDocument();
  });

  it("shows a 0 the server answered, named as an image", async () => {
    stubFetch(() =>
      jsonResponse(200, { date: "2026-07-31", streak: 0, todayCounts: false }),
    );

    render(<HubStreak />);

    const stamp = await screen.findByRole("img", {
      name: messages.hoje.streak.aria(0),
    });
    expect(stamp).toHaveTextContent("0");
  });

  it("keeps the number unknown on a 401", async () => {
    const fetchMock = stubFetch(() =>
      jsonResponse(401, { error: "no-session" }),
    );

    render(<HubStreak />);
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expectNoNumber();
  });

  it("keeps the number unknown on a body the contract refuses", async () => {
    const fetchMock = stubFetch(() =>
      jsonResponse(200, {
        date: "2026-07-31",
        streak: "3",
        todayCounts: false,
      }),
    );

    render(<HubStreak />);
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expectNoNumber();
  });

  it("sends exactly one credentialed GET to /streak", async () => {
    const fetchMock = stubFetch(() =>
      jsonResponse(200, { date: "2026-07-31", streak: 1, todayCounts: true }),
    );

    render(<HubStreak />);
    await screen.findByLabelText(messages.hoje.streak.aria(1));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/streak", {
      credentials: "include",
    });
  });
});
