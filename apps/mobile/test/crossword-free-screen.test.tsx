import { generateCrossword } from "@miolos/games/crossword";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import { settingsFrom, writeSettings } from "@miolos/play/settings/settings";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { createWorkletRuntime } from "react-native-worklets";

import { PartidaCruzadinha } from "../src/dev/partida-cruzadinha";
import { CrosswordFreeScreen } from "../src/free-play/crossword-free-screen";
import { nativePlatform } from "../src/platform/native-platform";
import { typeKeys } from "./key-touch";
import { hidden, press, styleOf } from "./sudoku-helpers";

jest.mock("../src/play/haptics", () => ({
  feel: jest.fn(),
  setHaptics: jest.fn(),
}));

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const { size: sizes, solved } = messages.freePlay;
const { play } = messages.games.crossword;

const jobs: {
  readonly input: readonly [number, 5 | 7];
  readonly finish: () => Promise<void>;
}[] = [];
const deps = {
  pickSeed: () => 486,
  generate: (seed: number, size: 5 | 7 = 5) =>
    new Promise<ReturnType<typeof generateCrossword>>((resolve) => {
      jobs.push({
        input: [seed, size],
        finish: () =>
          act(() => {
            resolve(generateCrossword(seed, size));
          }),
      });
    }),
};

const waiting = () => screen.queryByText(messages.freePlay.generating);
const layout = () =>
  fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602 } },
  });
const type = (letters: string) => typeKeys([...letters]);

async function job(count: number) {
  await screen.findByTestId("board-well");
  await act(async () => {
    while (jobs.length < count) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  });
  return jobs[count - 1]!;
}

async function start(screenToRender = <CrosswordFreeScreen deps={deps} />) {
  writeSettings(settingsFrom(null));
  await render(screenToRender, { wrapper: GestureHandlerRootView });
  await layout();
}

beforeEach(() => {
  jest.clearAllMocks();
  jobs.length = 0;
});

describe("free Cruzadinha", () => {
  it("T-MOB-S811 plays from the wait to the card, and deals again", async () => {
    await start();
    expect(waiting()).toBeOnTheScreen();
    expect(screen.getByText(play.cluePrompt, hidden)).toBeOnTheScreen();
    expect(screen.getByTestId("keyface-q", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("cell-0", hidden)).toBeNull();
    const { input, finish } = await job(1);
    expect(input).toEqual([486, 5]);
    await finish();
    await layout();
    expect(waiting()).toBeNull();
    expect(screen.getByText(play.progressShort(0, 19))).toBeOnTheScreen();

    await type("uninoraemanaedenola");
    await screen.findByText(
      solved.modeLine(
        messages.freePlay.modeTag,
        messages.games.crossword.name,
        sizes.option(5),
      ),
      {},
      { timeout: 10_000 },
    );
    await fireEvent.press(screen.getByText(solved.again.crossword));
    await job(2);
    await layout();
    expect(waiting()).toBeOnTheScreen();
  });

  it("T-MOB-S812 a size change during the wait plays only the last", async () => {
    await start();
    await job(1);
    await press(sizes.aria(7));
    await job(2);
    await jobs[0]!.finish();
    expect(waiting()).toBeOnTheScreen();
    await jobs[1]!.finish();
    await layout();
    expect(screen.getByText(play.progressShort(0, 36))).toBeOnTheScreen();
    expect(screen.getByTestId("cell-48")).toBeOnTheScreen();
  });

  it("T-MOB-S812a a hint writes a letter and says why in a card", async () => {
    await start();
    await (await job(1)).finish();
    await layout();
    await press(/^Usar dica — 3/);
    expect(screen.getByText(play.progressShort(1, 19))).toBeOnTheScreen();
    expect(screen.getByTestId("hint-card", hidden)).toBeOnTheScreen();
    expect(styleOf("cell-0").width).toBeCloseTo((358 - 22 - 12) / 5);
  });

  it("T-MOB-S813 asks the worker when no other generator is given", async () => {
    await start(<CrosswordFreeScreen />);
    await screen.findByText(
      play.progressShort(0, 19).replace("19", ""),
      { exact: false },
      { timeout: 30_000 },
    );
    expect(createWorkletRuntime).toHaveBeenCalled();
  });

  it("T-MOB-S815 the flows' game is seed 486, and the deal after a win never comes", async () => {
    await start(<PartidaCruzadinha />);
    await screen.findByText(play.progressShort(0, 19), {}, { timeout: 10_000 });
    await layout();
    await type("uninoraemanaedenola");
    await fireEvent.press(
      await screen.findByText(solved.again.crossword, {}, { timeout: 10_000 }),
    );
    await screen.findByTestId("board-well");
    await layout();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    expect(waiting()).toBeOnTheScreen();
    await press(sizes.aria(7));
    await screen.findByText(play.progressShort(0, 36), {}, { timeout: 10_000 });
  });

  it("T-MOB-S815a the flows' hint follows the entry turned vertical", async () => {
    await start(<PartidaCruzadinha />);
    await screen.findByText(play.progressShort(0, 19), {}, { timeout: 10_000 });
    await layout();
    await fireEvent.press(screen.getByTestId("cell-1"));
    await fireEvent.press(screen.getByTestId("cell-1"));
    await type("no");
    await press(/^Usar dica — 3/);
    expect(screen.getByTestId("cell-11").props.accessibilityLabel).toBe(
      "linha 3, coluna 2: letra m",
    );
  });
});
