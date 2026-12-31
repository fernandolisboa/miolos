import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Dimensions, Text as NativeText } from "react-native";

import { RoundStamp } from "../src/conclusion/round-stamp";
import { nativePlatform } from "../src/platform/native-platform";
import { Distribution } from "../src/stats/distribution";
import { Button } from "../src/ui/button";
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
const big = () => {
  const fresh =
    jest.requireActual<typeof import("react-native")>("react-native");
  jest.spyOn(fresh.Dimensions, "get").mockReturnValue(BIG);
};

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

it("T-MOB-S1765a the clue bar holds four lines and its button sits below", async () => {
  await openDaily(BOARDS.crossword.puzzle, {}, { before: big });
  await measure();
  expect(flat(screen.getByTestId("clue-bar")).height).toBe(
    4 * 19.5 * 2 + 2 * (8 + 1.5),
  );
  expect(flat(screen.getByTestId("clue-row")).flexDirection).toBe("column");
  expect(within(screen.getByTestId("clue-bar")).queryByText(/./)).toHaveProp(
    "numberOfLines",
    4,
  );
});

it("T-MOB-S1765b the Termo notice grows, with the retry below the words", async () => {
  await openDaily({ game: "termo", date: TODAY }, {}, { before: big });
  await measure();
  const notice = flat(screen.getByTestId("notice"));
  expect(notice.flexDirection).toBe("column");
  expect(Number(notice.minHeight) % 2).toBe(0);
  expect(Number(notice.minHeight)).toBeGreaterThanOrEqual(36);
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
  expect(within(scroll).getByText("long")).toBeOnTheScreen();
});

it("T-MOB-S1766a the menu scrolls inside the room under its button", async () => {
  await open({
    page: page("hub/hoje"),
    routes: { "/day": answers(aDay(TODAY)) },
    before: big,
  });
  await fireEvent.press(
    screen.getByRole("button", { name: messages.hoje.menu.label }),
  );
  expect(flat(screen.getByTestId("hub-menu-scroll")).maxHeight).toBeLessThan(
    640,
  );
});
