import { messages } from "@miolos/play/i18n";
import { privacyPage } from "@miolos/play/legal/privacy";
import { installPlatform } from "@miolos/play/platform";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Dimensions, Text as NativeText } from "react-native";

import { CalendarCard } from "../src/archive/calendar-card";
import { LateResult } from "../src/archive/late-result";
import { RoundStamp } from "../src/conclusion/round-stamp";
import { MinesweeperSizeForm } from "../src/free-play/minesweeper-size-form";
import { DoneToday } from "../src/hub/done-today";
import { nativePlatform } from "../src/platform/native-platform";
import { Distribution } from "../src/stats/distribution";
import { TERMO_LAYOUT } from "../src/termo/layout";
import { Button } from "../src/ui/button";
import { PageFrame } from "../src/ui/page-frame";
import { SheetFrame } from "../src/ui/sheet-frame";
import { type } from "../src/ui/type";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { statsOf } from "./a-stats";
import { noAnswer } from "./api";
import { BOARDS, type NewDaily } from "./daily-boards";
import { measure, openDaily } from "./open-daily";
import { answers, flat, hidden, open } from "./open-screen";

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const window = Dimensions.get("window");
const BIG = { width: 360, height: 640, scale: 2, fontScale: 2 };
// A launch loads React Native afresh, so the window is set after it.
const sized = (size: typeof BIG) => () => {
  const fresh =
    jest.requireActual<typeof import("react-native")>("react-native");
  jest.spyOn(fresh.Dimensions, "get").mockReturnValue(size);
};
const big = sized(BIG);

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
});

afterEach(() => {
  Dimensions.set({ window });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const texts = (of: ReturnType<typeof screen.getByTestId>) =>
  of.queryAll((node) => node.type === "Text");

const page = (path: "hub/hoje" | "stats/stats-screen") => () =>
  path === "hub/hoje"
    ? jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
        .Hoje
    : jest.requireActual<typeof import("../src/stats/stats-screen")>(
        "../src/stats/stats-screen",
      ).StatsScreen;

const DAILIES = {
  ...BOARDS,
  binairo: {
    puzzle: {
      game: "binairo",
      date: TODAY,
      size: 8,
      givens: Array.from({ length: 64 }, (_, i) => (i === 0 ? 1 : null)),
    },
  },
  termo: { puzzle: { game: "termo", date: TODAY } },
} as const;

it.each(["termo", "binairo", ...(Object.keys(BOARDS) as NewDaily[])] as const)(
  "T-MOB-S1764 %s draws nothing on its board that grows, and nothing past 2x",
  async (game) => {
    await openDaily(DAILIES[game].puzzle, { "/termo/guess": noAnswer });
    await measure();
    for (const text of texts(screen.container)) {
      expect(
        text.props.allowFontScaling === false ||
          text.props.maxFontSizeMultiplier === 2,
      ).toBe(true);
    }
    const board = screen.getByTestId("board-card", hidden);
    const keys = screen.queryAllByTestId(/^keyface-/, hidden);
    for (const text of [board, ...keys].flatMap(texts)) {
      expect(text.props.allowFontScaling).toBe(false);
    }
  },
);

it("T-MOB-S1765 at 2x on a narrow phone Hoje is one column", async () => {
  await open({
    page: page("hub/hoje"),
    routes: { "/day": answers(aDay(TODAY)) },
    before: big,
  });
  expect(screen.getAllByTestId("card-row")).toHaveLength(7);
  expect(flat(screen.getByTestId("hoje-header")).flexDirection).toBe("column");
  expect(flat(screen.getByTestId("doors")).flexDirection).toBe("column");
  expect(flat(screen.getByTestId("progress")).minHeight).toBe(76);
});

it("T-MOB-S1772 the calendar's seven column heads never grow into each other", async () => {
  await render(<CalendarCard dates={[TODAY]} />);
  for (const weekday of messages.archive.calendar.weekdays) {
    expect(screen.getByText(weekday, hidden)).toHaveProp(
      "allowFontScaling",
      false,
    );
  }
});

it.each([
  [BIG, 4, "column"],
  [{ width: 430, height: 932, scale: 3, fontScale: 1.353 }, 4, "row"],
  [{ width: 360, height: 640, scale: 2, fontScale: 1 }, 2, "row"],
])(
  "T-MOB-S1765a the clue bar at %o holds %d lines, in a %s",
  async (size, lines, direction) => {
    await openDaily(BOARDS.crossword.puzzle, {}, { before: sized(size) });
    await measure();
    expect(flat(screen.getByTestId("clue-bar")).height).toBe(
      lines * 19.5 * size.fontScale + 2 * (8 + 1.5),
    );
    expect(flat(screen.getByTestId("clue-row")).flexDirection).toBe(direction);
    expect(within(screen.getByTestId("clue-bar")).queryByText(/./)).toHaveProp(
      "numberOfLines",
      lines,
    );
  },
);

it("T-MOB-S1765b the Termo notice grows, with the retry below the words", async () => {
  await openDaily({ game: "termo", date: TODAY }, {}, { before: big });
  await measure();
  const notice = flat(screen.getByTestId("notice"));
  expect(notice.flexDirection).toBe("column");
  expect(notice.minHeight).toBe(2 * TERMO_LAYOUT.classico.noticeHeight);
});

it("T-MOB-S1765c the fixed boxes around words grow with them", async () => {
  Dimensions.set({ window: { ...window, ...BIG } });
  await render(
    <>
      <RoundStamp
        accent="binairo"
        face={{ label: "Tempo", value: "01:00", spoken: "carimbo" }}
        fresh={false}
      />
      <Button
        variant="accent"
        accent="binairo"
        label="Dica"
        badge="3"
        onPress={() => undefined}
      />
      <Distribution
        bars={[{ label: "1", name: "um", value: "5", share: 1 }]}
        accent="termo"
        today={undefined}
      />
    </>,
  );
  expect(flat(screen.getByTestId("round-stamp"))).toMatchObject({
    width: 216,
    height: 216,
  });
  const badge = screen.getByText("3").parent!;
  expect(flat(badge)).toMatchObject({ minWidth: 44, height: 44 });
  expect(flat(screen.getByText("1", hidden))).toMatchObject({ width: 32 });
});

it("T-MOB-S1765d a medal grows with its name", async () => {
  await open({
    page: page("stats/stats-screen"),
    routes: {
      "/stats": answers(statsOf(3)),
      "/stats/calendar": answers({
        days: [{ date: TODAY, state: "onTime", perfect: false }],
      }),
      "/stats/full-days": answers({ dates: [] }),
      "/medals": answers({ medals: ["first-win"] }),
    },
  });
  // Jest's window is 750 wide at 2x.
  expect(flat(screen.getByTestId("medal-first-win")).width).toBe(208);
});

it("T-MOB-S1765e the play page stacks its full-board line in two", async () => {
  await openDaily(
    { ...DAILIES.binairo.puzzle, givens: Array(64).fill(1) },
    {},
    { before: big },
  );
  await measure();
  expect(flat(screen.getByTestId("full-slot")).height).toBe(
    2 * type.note.lineHeight * 2,
  );
  expect(flat(screen.getByTestId("top-row")).flexWrap).toBe("wrap");
});

it("T-MOB-S1766 a sheet taller than the window scrolls", async () => {
  Dimensions.set({ window: { ...window, ...BIG } });
  await render(
    <SheetFrame name="rules" visible accent="binairo" onClose={() => undefined}>
      <NativeText>long</NativeText>
    </SheetFrame>,
  );
  const scroll = screen.getByTestId("rules-scroll");
  expect(flat(scroll).maxHeight).toBeLessThan(640);
  expect(flat(scroll).maxHeight).toBeGreaterThan(320);
  expect(within(scroll).getByText("long")).toBeOnTheScreen();
});

it.each([
  [640, 320, 640],
  [30, 44, 45],
])(
  "T-MOB-S1766a in a window %d high the menu scrolls in %d to %d",
  async (height, floor, ceiling) => {
    await open({
      page: page("hub/hoje"),
      routes: { "/day": answers(aDay(TODAY)) },
      before: sized({ ...BIG, height }),
    });
    await fireEvent.press(
      screen.getByRole("button", { name: messages.hoje.menu.label }),
    );
    const { maxHeight } = flat(screen.getByTestId("hub-menu-scroll"));
    expect(maxHeight).toBeGreaterThanOrEqual(floor);
    expect(maxHeight).toBeLessThan(ceiling);
  },
);

it.each([1, 2])(
  "T-MOB-S1768 a done row at %dx wraps its result, never its name",
  async (fontScale) => {
    Dimensions.set({ window: { ...window, width: 360, fontScale } });
    await render(
      <DoneToday
        games={["minesweeper"]}
        views={() => ({ label: "linha", result: "04:12", chip: "Feito" })}
      />,
    );
    // Centred, so a single line sits where it did before it could wrap.
    expect(flat(screen.getByRole("link"))).toMatchObject({
      flexWrap: "wrap",
      alignContent: "center",
      alignItems: "center",
    });
    const name = flat(screen.getByText(messages.games.minesweeper.name));
    expect(name).toMatchObject({ flexGrow: 1, maxWidth: "100%" });
    expect(name.flexShrink).toBeUndefined();
  },
);

it("T-MOB-S1769 the size fields grow with their digits", async () => {
  Dimensions.set({ window: { ...window, ...BIG } });
  await render(
    <MinesweeperSizeForm
      size={{ rows: 9, columns: 9, mines: 10 }}
      onPlay={() => undefined}
    />,
  );
  for (const field of screen.container.queryAll(
    (n) => n.type === "TextInput",
  )) {
    expect(flat(field).width).toBe(128);
    expect(field.props.maxFontSizeMultiplier).toBe(2);
  }
});

it.each([
  [1, 52 + 8 + 21],
  [2, 64 + 8 + 42],
])(
  "T-MOB-S1770 at %dx a late result holds %d for the share button",
  async (fontScale, room) => {
    Dimensions.set({ window: { ...window, width: 360, fontScale } });
    await render(
      <LateResult
        game="binairo"
        date={TODAY}
        outcome="won"
        alreadyConcluded={false}
        fresh={false}
      />,
    );
    expect(flat(screen.getByTestId("share-room")).minHeight).toBe(room);
  },
);

it.each([
  [messages.stats.title, 1],
  [privacyPage.title, 2],
])(
  "T-MOB-S1771 the page title %s shrinks to fit rather than break a word",
  async (title, lines) => {
    await render(<PageFrame title={title}>{null}</PageFrame>);
    const header = screen.getByRole("header", { name: title });
    expect(header).toHaveProp("adjustsFontSizeToFit", true);
    expect(header).toHaveProp("numberOfLines", lines);
  },
);
