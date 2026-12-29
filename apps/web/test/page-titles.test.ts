import { GAMES } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import type { Metadata } from "next";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/db", () => ({ getDb: () => ({}) }));
vi.mock("@miolos/db", () => ({}));

interface PageModule {
  readonly metadata?: Metadata;
  readonly generateMetadata?: (props: {
    params: Promise<Record<string, string>>;
  }) => Metadata | Promise<Metadata>;
}

const PAGES = import.meta.glob<PageModule>("../app/**/page.tsx");
const PARAMS = { data: "2026-02-22", mes: "2026-02" };
const HOME = "../app/page.tsx";
const UNINDEXED = [
  "../app/admin/page.tsx",
  "../app/ajustes/page.tsx",
  "../app/vincular/page.tsx",
];

async function resolve(load: () => Promise<PageModule>): Promise<Metadata> {
  const page = await load();
  return (
    (await page.generateMetadata?.({ params: Promise.resolve(PARAMS) })) ??
    page.metadata ??
    {}
  );
}

const resolved = await Promise.all(
  Object.entries(PAGES).map(
    async ([file, load]) => [file, await resolve(load)] as const,
  ),
);

describe("every page has its own title and description (T-WEB-S2442)", () => {
  it("no two pages share a title, and only Hoje keeps the site's own", () => {
    const owners = new Map<unknown, string>();
    for (const [file, metadata] of resolved) {
      const title = metadata.title ?? messages.meta.title;
      expect(owners.get(title), `${file} repeats another page's title`).toBe(
        undefined,
      );
      owners.set(title, file);
    }
    expect(owners.get(messages.meta.title)).toBe(HOME);
    expect(owners.size).toBeGreaterThan(GAMES.length * 4);
  });

  it("every indexable page but Hoje describes itself", () => {
    for (const [file, metadata] of resolved) {
      if (file === HOME || UNINDEXED.includes(file)) continue;
      expect(metadata.description, file).toBeTruthy();
      expect(metadata.description, file).not.toBe(messages.meta.description);
    }
  });
});

describe("the titles and descriptions of the per-game pages (T-WEB-S2443)", () => {
  const of = (route: string) =>
    new Map(resolved).get(`../app${route}/page.tsx`);

  it("names the page, and agrees in gender with the game", () => {
    expect(of("/sudoku")).toMatchObject({
      title: "Sudoku do dia — Miolos",
      description:
        "Um Sudoku novo por dia, igual para todo mundo. Grátis e sem cadastro.",
    });
    expect(of("/cruzadinha")?.description).toMatch(/^Uma Cruzadinha nova /);
    expect(of("/rainhas")?.description).toMatch(
      /^Um tabuleiro novo de Rainhas /,
    );
    expect(of("/sudoku/concluido")?.title).toBe(
      "Resultado: Sudoku do dia — Miolos",
    );
    expect(of("/modo-livre/sudoku")?.title).toBe(
      "Sudoku no modo livre — Miolos",
    );
    expect(of("/modo-livre")?.title).toBe("Modo livre — Miolos");
    expect(of("/estatisticas")?.title).toBe("Estatísticas — Miolos");
    expect(of("/privacidade")?.title).toBe("Política de Privacidade — Miolos");
    expect(of("/termos")?.title).toBe("Termos de Uso — Miolos");
  });

  it("no archive description lists games (T-WEB-S2443a)", () => {
    for (const route of ["/arquivo", "/arquivo/mes/[mes]", "/arquivo/[data]"]) {
      for (const game of GAMES) {
        expect(of(route)?.description).not.toContain(messages.games[game].name);
      }
    }
  });
});
