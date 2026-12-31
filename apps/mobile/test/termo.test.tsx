import type { TileState } from "@miolos/games/termo";
import { installPlatform } from "@miolos/play/platform";
import { settingsFrom, writeSettings } from "@miolos/play/settings/settings";
import { dark, light } from "@miolos/ui/tokens";
import { render, screen, within } from "@testing-library/react-native";
import { processColor, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";

import { CrosswordKeyboard } from "../src/crossword/crossword-keyboard";
import { nativePlatform } from "../src/platform/native-platform";
import { cardGrid } from "../src/termo/layout";
import { TermoBoards } from "../src/termo/termo-board";
import { TermoSkeleton } from "../src/termo/termo-view";
import { touchKey } from "./key-touch";
import { DOWN } from "./touch";
import { hidden } from "./sudoku-helpers";
import {
  byId,
  deal,
  choose,
  flat,
  guess,
  open,
  start,
  styleById,
  type,
  type Node,
} from "./termo-helpers";

jest.mock("../src/play/haptics", () => ({
  feel: jest.fn(),
  setHaptics: jest.fn(),
}));

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const THEMES = [
  ["light", light],
  ["dark", dark],
] as const;
const TILE = 64.8;

const settle = (delay?: number) => ({
  transitionDuration: 150,
  transitionTimingFunction: "settle",
  ...(delay === undefined ? {} : { transitionDelay: delay }),
});
const face = (
  backgroundColor: string,
  borderColor: string,
  more: object = {},
) => ({
  width: expect.closeTo(TILE, 5) as number,
  height: expect.closeTo(TILE, 5) as number,
  alignItems: "center",
  justifyContent: "center",
  borderWidth: 1.5,
  borderStyle: "solid",
  borderRadius: 5,
  backgroundColor,
  borderColor,
  ...more,
});
const reveal = (delay?: number) => ({
  ...settle(delay),
  transitionProperty: ["backgroundColor", "borderColor"],
});

const only = (node: Node) => {
  expect(node.children).toHaveLength(1);
  return node.children[0] as Node;
};
const kids = (node: Node) => node.children as Node[];
const parts = (box: Node) => {
  expect(flat(box.props.style)).toEqual({});
  const [text, line] = kids(box) as [Node, Node];
  return {
    letter: text.children[0],
    scales: text.props.allowFontScaling as boolean,
    text: flat(text.props.style),
    line: flat(line.props.style),
  };
};
const letterOf = (tile: string) => parts(only(byId(tile)));
const lineAt = (ink: string, at: number, opacity: number, delay?: number) => ({
  position: "absolute",
  left: 0,
  right: 0,
  top: "50%",
  height: 2,
  marginTop: expect.closeTo(at - 1, 5) as number,
  backgroundColor: ink,
  opacity,
  ...(delay === undefined
    ? {}
    : { ...settle(delay), transitionProperty: "opacity" }),
});
const textAt = (size: number, color: string, more: object = {}) => ({
  fontFamily: "Fraunces-600-20",
  fontSize: size,
  lineHeight: expect.closeTo(size * 1.2, 5) as number,
  includeFontPadding: false,
  textTransform: "uppercase",
  color,
  ...more,
});
const inkSettles = (delay?: number) => ({
  ...settle(delay),
  transitionProperty: "color",
});

const theme = (scheme: "light" | "dark") => {
  jest.mocked(useColorScheme).mockReturnValue(scheme);
};

beforeEach(() => {
  jest.useFakeTimers();
  writeSettings(settingsFrom(null));
  theme("light");
});

afterEach(() => {
  jest.useRealTimers();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});

describe("a Termo tile", () => {
  it.each(THEMES)(
    "T-MOB-S1064 is drawn by its state in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open();
      await guess("longe");
      await type("a");
      const { paperDesk, paperTint, ink, ink2, line, lineSoft } = palette;
      expect(styleById("tile-0-0-0")).toEqual(
        face(paperTint, lineSoft, reveal(0)),
      );
      expect(styleById("tile-0-0-2")).toEqual(
        face(paperDesk, ink, reveal(120)),
      );
      expect(styleById("tile-0-0-4")).toEqual(
        face(palette.accentTermo, ink, reveal(240)),
      );
      expect(styleById("tile-0-1-0")).toEqual(face(paperDesk, ink2));
      expect(styleById("tile-0-1-1")).toEqual(
        face(paperDesk, ink, { borderWidth: 2 }),
      );
      expect(styleById("tile-0-1-2")).toEqual(face(paperDesk, line));
      expect(styleById("tile-0-2-0")).toEqual(face(paperDesk, line));
    },
  );

  it.each(THEMES)(
    "T-MOB-S1065 draws its letter and its line in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open();
      await guess("longe");
      await type("a");
      const { ink, ink2, paperDesk } = palette;
      expect(letterOf("tile-0-0-0")).toEqual({
        letter: "l",
        scales: false,
        text: textAt(34, ink2, inkSettles(0)),
        line: lineAt(ink, 0.5, 1, 0),
      });
      expect(letterOf("tile-0-0-2")).toEqual({
        letter: "n",
        scales: false,
        text: textAt(34, ink, inkSettles(120)),
        line: lineAt(ink, 0.316 * 34 + 5.9, 1, 120),
      });
      expect(letterOf("tile-0-0-4")).toEqual({
        letter: "e",
        scales: false,
        text: textAt(34, paperDesk, inkSettles(240)),
        line: lineAt(ink, 0, 0, 240),
      });
      expect(letterOf("tile-0-1-0")).toEqual({
        letter: "a",
        scales: false,
        text: textAt(34, ink),
        line: lineAt(ink, 0, 0),
      });
      expect(byId("tile-0-1-1").children).toEqual([]);
      expect(byId("tile-0-2-0").children).toEqual([]);
    },
  );
});

describe("the reveal", () => {
  const word = "longe";
  const tiles: readonly TileState[] = [
    "absent",
    "absent",
    "present",
    "absent",
    "correct",
  ];
  const board = (judged: boolean) => (
    <TermoBoards
      boards={[
        {
          guesses: judged ? [{ guess: word, tiles: tiles as never }] : [],
          activeRow: null,
          heldRow: judged ? null : 0,
          editable: true,
        },
      ]}
      rows={6}
      grid={cardGrid("classico", 358)}
      draft={{
        draft: ["", "", "", "", ""],
        cursor: 0,
        pending: judged ? null : word,
        onSelect: () => undefined,
      }}
    />
  );

  it("T-MOB-S1066 a word that waits has a dashed edge and an unseen line", async () => {
    await render(board(false));
    expect(styleById("tile-0-0-1")).toEqual(
      face(light.paperDesk, light.ink2, {
        ...reveal(),
        borderStyle: "dashed",
      }),
    );
    const { letter, text, line } = letterOf("tile-0-0-1");
    expect(letter).toBe("o");
    expect(text).toEqual(textAt(34, light.ink, inkSettles()));
    expect(line).toEqual({
      ...lineAt(light.ink, 0, 0),
      ...settle(),
      transitionProperty: "opacity",
    });
    expect(byId("row-0-0")).toHaveProp(
      "accessibilityLabel",
      "tentativa 1 de 6: l, o, n, g, e, aguardando resposta",
    );
  });

  it("T-MOB-S1067 the judged row is the same mounted views as the one that waited", async () => {
    const view = await render(board(false));
    const mounted = () =>
      [0, 1, 2, 3, 4].flatMap((slot) => {
        const tile = byId(`tile-0-0-${slot}`);
        return [tile, ...kids(only(tile))];
      });
    const before = mounted();
    expect(before).toHaveLength(15);
    await view.rerender(board(true));
    mounted().forEach((node, at) => {
      expect(node).toBe(before[at]);
    });
    expect(styleById("tile-0-0-4").backgroundColor).toBe(light.accentTermo);
  });

  it("T-MOB-S1068 nothing moves with reduced motion", async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(board(true));
    expect(styleById("tile-0-0-2")).toEqual(face(light.paperDesk, light.ink));
    const { text, line } = letterOf("tile-0-0-2");
    expect(text).toEqual(textAt(34, light.ink));
    expect(line).toEqual(lineAt(light.ink, 16.644, 1));
  });
});

describe("the Termo card", () => {
  it.each(THEMES)(
    "T-MOB-S1069 is tilted paper over a hard shadow in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open();
      expect(styleById("board-card")).toEqual({
        width: 358,
        transform: [{ rotate: "0.7deg" }],
      });
      const card = within(byId("board-card"));
      expect(flat(card.getByTestId("raised-face").props.style)).toMatchObject({
        padding: 10,
        borderWidth: 1,
        borderColor: palette.line,
        borderRadius: 6,
        backgroundColor: palette.paperCard,
      });
      expect(flat(card.getByTestId("raised-shadow").props.style)).toMatchObject(
        {
          top: 5,
          left: 5,
          right: -5,
          bottom: -5,
          backgroundColor: `${palette.accentTermo}33`,
        },
      );
    },
  );

  it.each([
    ["classico", 1, 6, 10, 3, { minHeight: 338, marginTop: 0 }],
    ["dueto", 2, 7, 6, 3, { minHeight: 235, marginTop: 0 }],
    ["quarteto", 4, 9, 6, 2, { minHeight: 505, marginTop: 8 }],
  ] as const)(
    "T-MOB-S1070 lays out the %s boards",
    async (variant, boards, rows, padding, gap, well) => {
      await open(variant);
      expect(styleById("board-well")).toEqual({
        flex: 1,
        alignSelf: "stretch",
        ...well,
      });
      const [center] = kids(byId("board-well")) as [Node];
      expect(flat(center.props.style)).toEqual({
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: "center",
        justifyContent: "center",
      });
      const paper = within(byId("board-card")).getByTestId("raised-face");
      expect(flat(paper.props.style).padding).toBe(padding);
      expect(screen.getAllByTestId(/^row-/)).toHaveLength(boards * rows);
      expect(screen.getAllByTestId(/^tile-/)).toHaveLength(boards * rows * 5);

      const all = only(paper);
      expect(flat(all.props.style)).toEqual({ gap: 6 });
      expect(all.children).toHaveLength(boards === 4 ? 2 : 1);
      const lines = kids(all).map((line) => {
        expect(flat(line.props.style)).toEqual({
          flexDirection: "row",
          gap: 10,
        });
        return kids(line).map((board) => {
          expect(flat(board.props.style)).toEqual({ gap });
          return kids(board)[0]!.props.testID as string;
        });
      });
      expect(lines.flat()).toEqual(
        Array.from({ length: boards }, (_unused, at) => `row-${at}-0`),
      );
      for (const row of ["row-0-0", "row-0-1"]) {
        expect(styleById(row)).toEqual({ flexDirection: "row", gap });
      }
    },
  );

  it("T-MOB-S1071 the letter waiting on another board is drawn there too", async () => {
    await open("dueto");
    await type("a");
    const small = {
      width: expect.closeTo(31, 5) as number,
      height: expect.closeTo(31, 5) as number,
    };
    expect(styleById("row-1-0")).toEqual({ flexDirection: "row", gap: 3 });
    expect(styleById("tile-1-0-0")).toEqual(
      face(light.paperDesk, light.ink2, small),
    );
    expect(styleById("tile-1-0-1")).toEqual(
      face(light.paperDesk, light.line, small),
    );
    expect(letterOf("tile-1-0-0")).toMatchObject({
      letter: "a",
      text: { fontSize: expect.closeTo(18.795, 5) as number },
      line: { opacity: 0 },
    });
  });
});

const keyFace = (id: string) => {
  const key = within(byId(`keyface-${id}`));
  const drawn = key.getByTestId("raised-face", hidden);
  return {
    face: flat(drawn.props.style),
    shadow: key.queryByTestId("raised-shadow", hidden),
    inside: kids(drawn),
  };
};
const centred = { justifyContent: "center" };
const lifted = { justifyContent: "flex-start", paddingTop: 2 };
const keyBox = (
  backgroundColor: string,
  borderColor: string,
  place: object = centred,
) => ({
  borderRadius: 6,
  height: 48,
  alignItems: "center",
  ...place,
  borderWidth: 1.5,
  borderColor,
  backgroundColor,
  transform: [{ translateX: 0 }, { translateY: 0 }],
  ...settle(),
  transitionProperty: "transform",
});

// Each row's indent and its keys' ids, all on letters of the same width.
const columns = (rows: Node, letter: number) =>
  kids(rows).map((row) => {
    expect(flat(row.props.style)).toEqual({ flexDirection: "row" });
    const [indent, ...keys] = kids(row);
    return [
      Number.parseFloat(String(flat(indent!.props.style).width)),
      ...keys.map((key) => {
        const drawn = only(key);
        const rest = flat(drawn.props.style).flex === 1;
        expect(flat(drawn.props.style)).toEqual({
          paddingHorizontal: 2,
          ...(rest ? { flex: 1 } : { width: `${letter}%` }),
        });
        const id = String(drawn.props.testID).slice("key-".length);
        return rest ? `${id} takes the rest` : id;
      }),
    ];
  });

describe("a Termo key", () => {
  it.each(THEMES)(
    "T-MOB-S1072 is drawn by its state in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open();
      await guess("longe");
      const { paperCard, paperTint, ink, ink2, line } = palette;
      const drawn = (id: string) => {
        const { face: box, shadow, inside } = keyFace(id);
        expect(inside).toHaveLength(1);
        return {
          box,
          shadow: shadow && flat(shadow.props.style),
          ...parts(inside[0]!),
        };
      };
      const shadow = {
        position: "absolute",
        top: 2,
        left: 2,
        right: -2,
        bottom: -2,
        borderRadius: 6,
        backgroundColor: `${ink}1A`,
      };
      const scales = false;
      expect(drawn("q")).toEqual({
        box: keyBox(paperCard, line),
        shadow,
        letter: "q",
        scales,
        text: textAt(15, ink),
        line: lineAt(ink, 0, 0),
      });
      expect(drawn("e")).toEqual({
        box: keyBox(palette.accentTermo, ink),
        shadow,
        letter: "e",
        scales,
        text: textAt(15, palette.paperDesk),
        line: lineAt(ink, 0, 0),
      });
      expect(drawn("n")).toEqual({
        box: keyBox(paperCard, ink),
        shadow,
        letter: "n",
        scales,
        text: textAt(15, ink),
        line: lineAt(ink, 10, 1),
      });
      expect(drawn("l")).toEqual({
        box: keyBox(paperTint, ink2),
        shadow: null,
        letter: "l",
        scales,
        text: textAt(15, ink2),
        line: lineAt(ink, 1, 1),
      });
    },
  );

  it.each(THEMES)(
    "T-MOB-S1073 enter and erase are drawn glyphs in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open();
      const glyphs = ["enter", "erase"].map((id) => {
        const { face: box, inside } = keyFace(id);
        expect(box).toEqual(keyBox(palette.paperCard, palette.line));
        const [svg] = inside as [Node];
        expect(svg.props).toMatchObject({ width: 19, height: 19 });
        const [path] = svg.queryAll((node) => "d" in node.props);
        expect(path!.props.stroke).toMatchObject({
          payload: processColor(palette.ink),
        });
        return path!.props.d as string;
      });
      expect(glyphs[0]).toMatch(/^M20/);
      expect(glyphs[1]).toMatch(/^M9 5h11/);
    },
  );

  it("T-MOB-S1074 sinks 1 dp into its shadow while it is held", async () => {
    await open();
    await touchKey("u", DOWN);
    const { face: box, shadow } = keyFace("u");
    expect(box.transform).toEqual([{ translateX: 1 }, { translateY: 1 }]);
    expect(flat(shadow!.props.style).top).toBe(2);
    expect(keyFace("i").face.transform).toEqual([
      { translateX: 0 },
      { translateY: 0 },
    ]);
  });

  it.each([
    ["classico", { minHeight: 2 * 36 }, 20],
    ["dueto", { minHeight: 2 * 36 }, 20],
    ["quarteto", { minHeight: 2 * 28 }, 0],
  ] as const)(
    "T-MOB-S1075 lies on the site's columns under the %s board",
    async (variant, notice, gap) => {
      await open(variant);
      expect(styleById("notice")).toEqual({
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 8,
        ...notice,
      });
      expect(styleById("termo-keyboard")).toEqual({
        alignSelf: "center",
        width: "100%",
        maxWidth: 350,
        marginTop: gap,
      });
      const wide = only(byId("termo-keyboard"));
      expect(flat(wide.props.style)).toEqual({ marginHorizontal: -2 });
      const rows = only(wide);
      expect(flat(rows.props.style)).toEqual({ gap: 4 });
      expect(columns(rows, 100 / 11)).toEqual([
        [0, ..."qwertyuiop", "erase takes the rest"],
        [50 / 11, ..."asdfghjkl", "enter takes the rest"],
        [200 / 11, ..."zxcvbnm"],
      ]);
    },
  );

  it("T-MOB-S1110 leaves the Cruzadinha's keys on their own columns", async () => {
    await render(
      <CrosswordKeyboard
        onLetter={() => undefined}
        onErase={() => undefined}
      />,
      { wrapper: GestureHandlerRootView },
    );
    const rows = byId("key-q").parent!.parent!.parent!;
    expect(flat(rows.props.style)).toEqual({ gap: 4 });
    expect(columns(rows, 8.9)).toEqual([
      [0, ..."qwertyuiop", "erase takes the rest"],
      [4.45, ..."asdfghjkl"],
      [17.8, ..."zxcvbnm"],
    ]);
  });
});

describe("a split key", () => {
  const segment = (node: Node) => {
    expect(flat(node.props.style)).toEqual({ flex: 1 });
    const [drawn] = kids(node);
    return drawn === undefined ? null : flat(drawn.props.style);
  };
  const box = { flex: 1, borderRadius: 2, overflow: "hidden" };
  const strip = {
    position: "absolute",
    right: 2,
    bottom: 2,
    left: 2,
    height: 18,
    gap: 2,
  };

  it.each(THEMES)(
    "T-MOB-S1076 shows one mark per board in the %s theme",
    async (scheme, palette) => {
      theme(scheme);
      await open("quarteto");
      await guess("termo", "manga", "anzol");
      const correct = { ...box, backgroundColor: palette.accentTermo };
      const present = { ...box, borderWidth: 1.5, borderColor: palette.ink };
      const absent = { ...box, backgroundColor: palette.paperTint };
      const marks = (id: string) => {
        const { face: drawn, shadow, inside } = keyFace(id);
        expect(drawn).toEqual(keyBox(palette.paperCard, palette.line, lifted));
        expect(shadow).not.toBeNull();
        expect(inside).toHaveLength(2);
        const [segments, letter] = inside as [Node, Node];
        expect(flat(segments.props.style)).toEqual(strip);
        expect(parts(letter).text).toEqual(textAt(15, palette.ink));
        expect(parts(letter).line.opacity).toBe(0);
        return kids(segments).map((row) => {
          expect(flat(row.props.style)).toEqual({
            flex: 1,
            flexDirection: "row",
            gap: 2,
          });
          return kids(row).map(segment);
        });
      };
      // imune, anzol (found, so blank), vejam and odeia.
      expect(marks("e")).toEqual([
        [present, null],
        [correct, present],
      ]);
      expect(marks("o")).toEqual([
        [absent, null],
        [absent, present],
      ]);

      const { stroke, ...line } = byId("keyface-o").queryAll(
        (node) => "x2" in node.props,
      )[0]!.props as Record<string, unknown>;
      expect(line).toMatchObject({
        x1: "0",
        y1: "0",
        x2: "100%",
        y2: "100%",
        strokeWidth: 1.2,
      });
      expect(stroke).toMatchObject({ payload: processColor(palette.ink2) });
      expect(
        byId("keyface-e").queryAll((node) => "x2" in node.props),
      ).toHaveLength(0);
    },
  );

  it("T-MOB-S1077 is the plain struck key once every open board refuses the letter", async () => {
    await open("dueto");
    await guess("termo");
    const struck = keyFace("t");
    expect(struck.face).toEqual(keyBox(light.paperTint, light.ink2, lifted));
    expect(struck.shadow).toBeNull();
    expect(struck.inside).toHaveLength(1);
    expect(parts(struck.inside[0]!)).toMatchObject({
      text: { color: light.ink2 },
      line: lineAt(light.ink, 1, 1),
    });
    expect(keyFace("q").inside).toHaveLength(1);
    expect(keyFace("m").inside).toHaveLength(2);
  });

  it.each(["dueto", "quarteto"] as const)(
    "T-MOB-S1580 no mark reaches a letter's box on the %s keyboard",
    async (variant) => {
      await open(variant);
      const checked = () => {
        for (const id of "qwertyuiopasdfghjklzxcvbnm") {
          const { face: drawn, inside } = keyFace(id);
          const letter = parts(inside.at(-1)!).text;
          const marks =
            inside.length > 1 ? flat(inside[0]!.props.style) : strip;
          const below =
            Number(drawn.paddingTop) +
            Number(letter.lineHeight) +
            Number(marks.height) +
            Number(marks.bottom);
          expect(drawn).toMatchObject(lifted);
          expect(below + 2 * Number(drawn.borderWidth)).toBeLessThanOrEqual(
            Number(drawn.height),
          );
        }
        for (const id of ["enter", "erase"]) {
          expect(keyFace(id).face).toMatchObject(centred);
        }
      };
      checked();
      await guess("termo", "manga");
      checked();
    },
  );

  it.each([
    ["classico", centred],
    ["dueto", lifted],
    ["quarteto", lifted],
  ] as const)(
    "T-MOB-S1581 the %s skeleton puts its letters where the keys will",
    async (variant, place) => {
      await start(<TermoSkeleton variant={variant} />);
      expect(keyFace("q").face).toMatchObject(place);
      expect(keyFace("enter").face).toMatchObject(centred);
    },
  );

  it("T-MOB-S1078 a new variant's keyboard starts clean", async () => {
    await open("dueto");
    await guess("termo");
    await choose("quarteto");
    await deal("quarteto");
    expect(screen.queryAllByTestId("segment", hidden)).toEqual([]);
    expect(keyFace("t").face.backgroundColor).toBe(light.paperCard);
  });
});
