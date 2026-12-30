import { messages, playRoutes } from "@miolos/play/i18n";
import {
  writePlayRecord,
  type SudokuPlayRecord,
} from "@miolos/play/play/play-record";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HubCardAction } from "../app/hub-day-state";
import HojePage from "../app/page";
import { bodyOf, decl, stylesheet } from "./css-source";
import { tileFor } from "./hub-tile";

// Next's own shape: the status is context, and only the tapped link's is pending.
vi.mock("next/link", async () => {
  const react = await import("react");
  const Status = react.createContext({ pending: false });
  function Link({
    href,
    children,
    ...rest
  }: React.ComponentProps<"a"> & { readonly href: string }) {
    const [pending, setPending] = react.useState(false);
    return (
      <a
        {...rest}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          setPending(true);
        }}
      >
        <Status value={{ pending }}>{children}</Status>
      </a>
    );
  }
  return { default: Link, useLinkStatus: () => react.useContext(Status) };
});

const DATE = "2026-07-31";

const SOLVED_SUDOKU: SudokuPlayRecord = {
  v: 1,
  game: "sudoku",
  date: DATE,
  entries: Array.from({ length: 81 }, () => null),
  grid: Array.from(
    { length: 9 },
    () => [1, 2, 3, 4, 5, 6, 7, 8, 9] as const,
  ).flat(),
  elapsedMs: 512_000,
  hintsUsed: 0,
  concluded: true,
  pendingSync: false,
  syncOutcome: "recorded",
};

const linkTo = (root: HTMLElement) =>
  within(root)
    .getAllByRole("link")
    .find((link) => link.getAttribute("href") === playRoutes.sudoku) ?? root;

const opening = () => document.querySelectorAll("[data-opening]");

const announced = () =>
  screen
    .getAllByRole("status")
    .filter((status) => status.textContent === messages.freePlay.generating);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${DATE}T15:00:00-03:00`));
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the tapped game on Hoje says it is opening (T-WEB-S2631)", () => {
  function tapAndCheck(link: HTMLElement): void {
    const name = link.getAttribute("aria-label") ?? link.textContent;
    expect(opening()).toHaveLength(0);
    expect(announced()).toHaveLength(0);

    fireEvent.click(link);

    expect(opening()).toHaveLength(1);
    expect(link.querySelector("[data-opening]")).not.toBeNull();
    expect(announced()).toHaveLength(1);
    expect(link).not.toContainElement(announced()[0] ?? null);
    expect(link.getAttribute("aria-label") ?? link.textContent).toBe(name);
  }

  it("on the card's Jogar, and on that card alone", () => {
    render(<HojePage />);

    tapAndCheck(linkTo(tileFor("sudoku")));
  });

  it("on a row of Feitos hoje", () => {
    writePlayRecord(SOLVED_SUDOKU);
    render(<HojePage />);
    const row = tileFor("sudoku");
    expect(row).toHaveAttribute("data-hub-done", "sudoku");

    tapAndCheck(linkTo(row));
  });

  it("on the done stamp of a card", () => {
    writePlayRecord(SOLVED_SUDOKU);
    const { container } = render(<HubCardAction game="sudoku" date={DATE} />);

    fireEvent.click(linkTo(container));

    expect(opening()).toHaveLength(1);
  });
});

describe("the opening card presses into its shadow without moving the page (T-WEB-S2632)", () => {
  const css = stylesheet("app/page.module.css");
  const phone = bodyOf(css, "@media (max-width: 768px)");

  it.each([
    [".card:has([data-opening])", "4px 4px 0"],
    [".doneRow:has([data-opening])", "2px 2px 0"],
  ])("%s slides 1px, loses 1px of shadow and is outlined", (rule, shadow) => {
    const body = bodyOf(css, rule);
    expect(decl(body, "translate")).toBe("1px 1px");
    expect(decl(body, "box-shadow")?.startsWith(`${shadow} `)).toBe(true);
    expect(decl(body, "outline")).toBe("2px solid var(--accent)");
    for (const untouched of [
      "animation",
      "background",
      "opacity",
      "transform",
    ]) {
      expect(decl(body, untouched)).toBeUndefined();
    }
  });

  it("shrinks the phone card's smaller shadow, and gives the flat row none", () => {
    expect(
      decl(bodyOf(phone, ".card:has([data-opening])"), "box-shadow"),
    ).toMatch(/^var\(--shadow-sm\)\s/);
    expect(
      decl(bodyOf(phone, ".doneRow:has([data-opening])"), "box-shadow"),
    ).toBe("none");
  });

  it("keeps the accent outline on a row opened from the keyboard", () => {
    expect(
      decl(
        bodyOf(css, ".doneRow:has([data-opening]):focus-visible"),
        "outline-color",
      ),
    ).toBe("var(--accent)");
  });
});
