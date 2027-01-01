import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ARCHIVED, SCREENS } from "./day-screens";
import { serverPaint } from "./server-paint";

let root: ReturnType<typeof hydrateRoot> | undefined;
let container: HTMLElement;

beforeEach(() => {
  window.localStorage.clear();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
});

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = undefined;
  container.remove();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function paintThenHydrate(screen: () => ReactElement) {
  container = serverPaint(screen());
  document.body.append(container);
  const painted = {
    title: container.querySelector("h1"),
    state: container
      .querySelector("[data-play-state]")
      ?.getAttribute("data-play-state"),
  };
  const recovered = vi.fn();
  await act(async () => {
    root = hydrateRoot(container, screen(), {
      onRecoverableError: recovered,
    });
    await Promise.resolve();
  });
  return { painted, recovered };
}

async function expectOneTitle(screen: () => ReactElement) {
  const { painted, recovered } = await paintThenHydrate(screen);

  expect(painted.state).toBe("skeleton");
  expect(painted.title).not.toBeNull();
  expect(
    container
      .querySelector("[data-play-state]")
      ?.getAttribute("data-play-state"),
  ).toBe("playing");
  expect(container.querySelector("h1")).toBe(painted.title);
  expect(recovered).not.toHaveBeenCalled();
}

describe("a daily draws its title once (T-WEB-S2623)", () => {
  it.each(SCREENS)(
    "%s keeps the server's <h1> node when the board arrives",
    async (_route, screen) => {
      await expectOneTitle(screen);
    },
  );
});

describe("an archive day draws its title once (T-WEB-S2624)", () => {
  it.each(ARCHIVED)(
    "%s keeps the server's <h1> node when the board arrives",
    async (_game, screen) => {
      await expectOneTitle(screen);
    },
  );
});
