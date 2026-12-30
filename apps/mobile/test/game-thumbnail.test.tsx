import { GAMES, type Game } from "@miolos/core";
import {
  CELL_LINES,
  thumbnailLayout,
  THUMBNAILS,
} from "@miolos/play/hub/thumbnails";
import { dark, light } from "@miolos/ui/tokens";
import { render, screen, within } from "@testing-library/react-native";
import { processColor, useColorScheme } from "react-native";

import { GameThumbnail } from "../src/hub/game-thumbnail";
import { accentTint, alpha, mix } from "../src/theme";
import { flat, hidden } from "./open-screen";

type Props = Record<string, unknown>;
type Node = ReturnType<typeof screen.getByTestId>;

const palettes = { light, dark };

const all = (node: Node, name: string): Props[] =>
  node.queryAll(({ type }) => type === name).map(({ props }) => props);
const color = (hex: string) => ({ type: 0, payload: processColor(hex) });

async function draw(game: Game, scheme: "light" | "dark" = "light") {
  jest.mocked(useColorScheme).mockReturnValue(scheme);
  await render(<GameThumbnail game={game} />);
  const thumbnail = screen.getByTestId("thumbnail", hidden);
  const cells = within(thumbnail).getAllByTestId("thumbnail-cell", hidden);
  const of = (kind: string) =>
    cells[THUMBNAILS[game].cells.findIndex((cell) => cell.kind === kind)]!;
  return { thumbnail, cells, of };
}

const looks = {
  termo: ["correct", "present", "absent"],
  crossword: ["paper", "block", "across"],
  sudoku: ["paper", "given", "selected"],
  nonogram: ["filled", "paper"],
  binairo: ["one", "zero", "empty"],
  queens: ["region1", "region2", "region3", "region4", "region5"],
  minesweeper: ["cover", "open", "count1", "count2", "count3"],
} as const satisfies Record<Game, readonly string[]>;

const expected = (scheme: "light" | "dark") => {
  const p = palettes[scheme];
  const region = alpha(p.ink, 0.3);
  return {
    correct: [p.accentTermo, p.ink, 1.2, p.paperDesk],
    present: [p.paperDesk, p.ink, 1.2, p.ink],
    absent: [p.paperTint, p.lineSoft, 1.2, p.ink2],
    paper: [p.paperDesk, p.line, 1, p.ink],
    block: [p.cellBlock, p.cellBlock, 1],
    across: [mix(p.accentCrossword, p.paperDesk, 0.2), p.line, 1, p.ink],
    given: [p.paperTint, p.line, 1, p.ink],
    selected: [p.accentSudoku, p.accentSudoku, 1, p.paperDesk],
    filled: [p.accentNonogram, alpha(p.ink, 0.5), 1],
    one: [p.accentBinairo, p.accentBinairo, 1, p.paperDesk],
    zero: [p.paperDesk, p.ink, 1.2, p.ink],
    empty: [p.paperDesk, p.line, 1],
    region1: [p.queensRegion1, region, 1],
    region2: [p.queensRegion2, region, 1],
    region3: [p.queensRegion3, region, 1],
    region4: [p.queensRegion4, region, 1],
    region5: [p.queensRegion5, region, 1],
    cover: [p.cellCover, null, 1],
    open: [p.cellOpen, null, 1],
    count1: [p.cellOpen, null, 1, p.mine1],
    count2: [p.cellOpen, null, 1, p.mine2],
    count3: [p.cellOpen, null, 1, p.mine3],
  } as const;
};

const cases = (["light", "dark"] as const).flatMap((scheme) =>
  GAMES.map((game) => [game, scheme] as const),
);

describe("the drawing of a game", () => {
  it.each(cases)(
    "T-MOB-S1167c %s in its own colours on the %s theme",
    async (game, scheme) => {
      const { thumbnail, cells, of } = await draw(game, scheme);
      const p = palettes[scheme];
      expect(cells).toHaveLength(THUMBNAILS[game].cells.length);
      expect(
        cells.map(({ props }) => (props.matrix as number[]).slice(4)),
      ).toEqual(
        cells.map((_cell, index) => {
          const { x, y } = thumbnailLayout(game).at(index);
          return [x, y];
        }),
      );
      for (const kind of looks[game]) {
        const [fill, edge, width, glyph] = expected(scheme)[kind] as readonly [
          string,
          string | null,
          number,
          string?,
        ];
        const [tile] = all(of(kind), "RNSVGRect");
        expect(tile).toMatchObject({
          fill: color(fill),
          stroke: edge === null ? null : color(edge),
          strokeWidth: width,
          width: 10,
          height: 10,
        });
        const [text] = all(of(kind), "RNSVGText");
        const written = THUMBNAILS[game].cells.find(
          (cell) => cell.kind === kind,
        )!.glyph;
        expect(text === undefined).toBe(written === undefined);
        if (text !== undefined) {
          expect(text).toMatchObject({
            fill: color(glyph!),
            font: { fontSize: 7.5, textAnchor: "middle" },
          });
        }
      }
      const face = within(thumbnail).getByTestId("raised-face", hidden);
      const shadow = within(thumbnail).getByTestId("raised-shadow", hidden);
      expect(flat(thumbnail)).toMatchObject({ width: 72, height: 72 });
      expect(thumbnail.props["aria-hidden"]).toBe(true);
      expect(flat(face)).toMatchObject({
        backgroundColor: p.paperCard,
        borderColor: p.line,
        borderWidth: 1,
      });
      expect(flat(shadow).backgroundColor).toBe(accentTint(p, game, 0.22));
      expect(flat(face.parent!.parent!).transform).toEqual([
        { rotate: `${THUMBNAILS[game].tilt}deg` },
      ]);
    },
  );

  it("T-MOB-S1167d letters are Fraunces and digits Instrument Sans", async () => {
    const letter = all((await draw("termo")).cells[0]!, "RNSVGText")[0]!;
    expect(letter.font).toMatchObject({ fontFamily: "Fraunces-600-20" });
    await screen.unmount();
    const digit = all((await draw("sudoku")).cells[0]!, "RNSVGText")[0]!;
    expect(digit.font).toMatchObject({ fontFamily: "InstrumentSans-600" });
  });

  it("T-MOB-S1167e strikes, underlines, dashes and bevels its cells", async () => {
    const lines = (node: Node) =>
      all(node, "RNSVGPath").map(({ d, stroke, strokeWidth }) => [
        d,
        stroke,
        strokeWidth,
      ]);
    const termo = await draw("termo");
    const ink = color(light.ink);
    expect(lines(termo.of("absent"))).toEqual([[CELL_LINES.strike, ink, 0.8]]);
    expect(lines(termo.of("present"))).toEqual([
      [CELL_LINES.underline, ink, 1],
    ]);
    expect(lines(termo.of("correct"))).toEqual([]);
    await screen.unmount();

    const binairo = await draw("binairo");
    const dash = (kind: string) =>
      all(binairo.of(kind), "RNSVGRect")[0]!.strokeDasharray;
    expect(dash("empty")).toEqual(["1.5", "1"]);
    expect(dash("zero")).toBeUndefined();
    await screen.unmount();

    const mines = await draw("minesweeper");
    expect(lines(mines.of("cover"))).toEqual([
      [CELL_LINES.light, color(mix("white", light.cellCover, 0.4)), 0.8],
      [CELL_LINES.dark, color(mix("black", light.cellCover, 0.28)), 1.2],
    ]);
  });

  it("T-MOB-S1167f draws the queens, the flag, the region borders and the frames", async () => {
    const queens = await draw("queens", "dark");
    const marked = queens.cells.filter(
      (cell) => all(cell, "RNSVGPath").length > 0,
    );
    expect(marked).toHaveLength(5);
    const crown = all(marked[0]!, "RNSVGPath")[0]!;
    expect(crown.fill).toEqual(color(dark.ink));
    expect(
      (all(marked[0]!, "RNSVGGroup").at(-1)!.matrix as number[]).map(
        (n) => n + 0,
      ),
    ).toEqual([0.25, 0, 0, 0.25, 2, 2]);
    const { boundaries, edge } = thumbnailLayout("queens");
    expect(
      all(queens.thumbnail, "RNSVGPath").find(({ d }) => d === boundaries),
    ).toMatchObject({ stroke: color(dark.ink), strokeWidth: 1.2 });
    expect(all(queens.thumbnail, "RNSVGRect").at(-1)).toMatchObject({
      x: edge.x,
      width: edge.width,
      stroke: color(dark.ink),
      strokeWidth: 1.5,
      rx: 2,
    });
    await screen.unmount();

    const mines = await draw("minesweeper", "dark");
    const flag =
      mines.cells[
        THUMBNAILS.minesweeper.cells.findIndex(({ mark }) => mark === "flag")
      ]!;
    expect(
      all(flag, "RNSVGPath").map(({ fill, stroke }) => fill ?? stroke),
    ).toContainEqual(color(dark.accentApp));
    expect(all(flag, "RNSVGPath").map(({ stroke }) => stroke)).toContainEqual(
      color(dark.ink),
    );
    expect(all(mines.thumbnail, "RNSVGRect")[0]).toMatchObject({
      fill: color(dark.line),
      width: thumbnailLayout("minesweeper").edge.width,
    });
  });
});
