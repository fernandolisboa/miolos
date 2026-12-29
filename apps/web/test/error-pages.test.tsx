import { readFileSync } from "node:fs";
import { join } from "node:path";

import { routes } from "@miolos/play/i18n";
import { fireEvent, render, screen } from "@testing-library/react";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Fraunces: () => ({ variable: "fraunces" }),
  Instrument_Sans: () => ({ variable: "instrument" }),
}));

import ErrorPage from "../app/error";
import GlobalError from "../app/global-error";
import RootLayout from "../app/layout";
import NotFound, { metadata } from "../app/not-found";
import { errorCopy } from "../src/errors/copy";
import { ThemeSync } from "../src/theme/theme-sync";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

const homeLink = () => screen.getByRole("link", { name: errorCopy.home });

describe("an unknown address (T-WEB-S2444)", () => {
  it("shows the Miolos page with a way home and its own title", () => {
    render(<NotFound />);

    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      errorCopy.notFound.title,
    );
    expect(homeLink().getAttribute("href")).toBe(routes.home);
    expect(metadata.title).toBe(errorCopy.notFound.pageTitle);
    expect(document.title).toBe(errorCopy.notFound.pageTitle);
  });
});

describe("a server error (T-WEB-S2445)", () => {
  it("retries through Next, and still offers a way home", () => {
    const retry = vi.fn();
    render(<ErrorPage retry={retry} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      errorCopy.server.title,
    );
    fireEvent.click(
      screen.getByRole("button", { name: errorCopy.server.retry }),
    );
    expect(retry).toHaveBeenCalledOnce();
    expect(homeLink().getAttribute("href")).toBe(routes.home);
    expect(document.title).toBe(errorCopy.server.pageTitle);
  });
});

describe("an error in the root layout (T-WEB-S2446)", () => {
  it("brings its own document, in pt-BR, with the same page", () => {
    const markup = renderToStaticMarkup(
      <GlobalError retry={() => undefined} />,
    );

    expect(markup).toMatch(/^<html lang="pt-BR" class="fraunces instrument">/);
    expect(markup).toContain(errorCopy.server.title);
    expect(markup).toContain(errorCopy.server.retry);
  });
});

describe("the stored theme on a client-rendered shell (T-WEB-S2447)", () => {
  it("is applied without the inline script", () => {
    localStorage.setItem("miolos-theme", "dark");
    render(<ThemeSync />);

    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("both shells mount the theme on the client (T-WEB-S2447a)", () => {
  const mounts = (node: ReactNode): boolean =>
    Children.toArray(node).some(
      (child) =>
        isValidElement<{ children?: ReactNode }>(child) &&
        (child.type === ThemeSync || mounts(child.props.children)),
    );

  it("so a 404 or a 500 keeps the player's choice", () => {
    expect(mounts(RootLayout({ children: null }))).toBe(true);
    expect(mounts(GlobalError({ retry: () => undefined }))).toBe(true);
  });
});

describe("the notice card's solid button keeps its label (T-WEB-S2448)", () => {
  it("no link rule outranks the button's own hover ink", () => {
    const css = readFileSync(
      join(import.meta.dirname, "../src/components/notice-card.module.css"),
      "utf8",
    );

    expect(css).not.toMatch(/\ba:hover/);
    expect(css).toMatch(/\.cta:hover \{[^}]*color: var\(--paper-desk\);/s);
  });
});
