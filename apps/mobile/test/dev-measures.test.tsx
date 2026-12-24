import { isValidBinairoSolution } from "@miolos/games/binairo";
import { installPlatform } from "@miolos/play/platform";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  createWorkletRuntime,
  type WorkletRuntime,
} from "react-native-worklets";

import { Partida, PARTIDA } from "../src/dev/partida";
import { summarise, timeSeeds, watchFrames } from "../src/dev/perf";
import { PerfChecks } from "../src/dev/perf-checks";
import { StrokeBench } from "../src/dev/stroke-bench";
import { nativePlatform } from "../src/platform/native-platform";

let mockMaxGap = 40;
jest.mock("../src/dev/perf", () => ({
  ...jest.requireActual<object>("../src/dev/perf"),
  freezeCheck: () => Promise.resolve({ maxGap: mockMaxGap, ms: 1 }),
  waitingRows: [["Linha", () => undefined]],
}));

jest.setTimeout(60_000);

installPlatform(nativePlatform);

afterEach(() => {
  jest.useRealTimers();
});

test("T-MOB-S285a: a summary reads nearest-rank percentiles to a tenth of a millisecond", () => {
  const samples = Array.from({ length: 20 }, (_unused, i) => 20.24 - i);

  expect(summarise(samples)).toEqual({
    n: 20,
    p50: 10.2,
    p95: 19.2,
    max: 20.2,
  });
  expect(summarise([])).toEqual({ n: 0, p50: 0, p95: 0, max: 0 });
});

test("T-MOB-S285b: a thread still blocked when the watch stops counts as a gap", () => {
  jest.useFakeTimers();
  const clock = jest.spyOn(performance, "now").mockReturnValue(0);
  const stop = watchFrames();
  clock.mockReturnValue(500);

  expect(stop()).toEqual([500]);
  clock.mockRestore();
});

test("T-MOB-S285c: a row stops at its seeds or its time, and counts a seed that threw", async () => {
  const run = jest.fn(() => {
    throw new Error("gave up");
  });

  expect((await timeSeeds(run, 3)).n).toBe(3);
  expect((await timeSeeds(() => undefined, 200, 0)).n).toBe(1);
});

test("T-MOB-S285g: starting the worker counts against the freeze limit", async () => {
  const { freezeCheck } =
    jest.requireActual<typeof import("../src/dev/perf")>("../src/dev/perf");
  let late = 0;
  const clock = jest
    .spyOn(performance, "now")
    .mockImplementation(() => Date.now() + late);
  jest.mocked(createWorkletRuntime).mockImplementationOnce(() => {
    late = 5_000;
    return {} as WorkletRuntime;
  });

  expect((await freezeCheck()).maxGap).toBeGreaterThanOrEqual(5_000);
  clock.mockRestore();
});

test.each([
  [100, 1],
  [101, 0],
])(
  "T-MOB-S285d: with a largest gap of %i ms the freeze mark shows %i time",
  async (gap, marks) => {
    mockMaxGap = gap;
    await render(<PerfChecks />);

    await screen.findByTestId("perf-done", {}, { timeout: 20_000 });

    expect(screen.queryAllByTestId("freeze-passed")).toHaveLength(marks);
    expect(screen.getByText(/^Linha · n 200/)).toBeOnTheScreen();
  },
);

test("T-MOB-S285e: the stroke bench paints every empty cell twice", async () => {
  const onDone = jest.fn();
  jest.useFakeTimers();
  await render(<StrokeBench onDone={onDone} />);
  // One frame per act: React commits when the act ends.
  for (let turn = 0; turn < 500 && onDone.mock.calls.length === 0; turn++) {
    await act(async () => {
      await jest.advanceTimersToNextTimerAsync();
    });
  }

  const [[{ commit }]] = onDone.mock.calls as [[{ commit: { n: number } }]];
  expect(commit.n).toBeGreaterThan(60);
  expect(commit.n % 2).toBe(0);
});

test("T-MOB-S285f: the flows' game has row 1 and column 1 empty and can be finished", async () => {
  expect(isValidBinairoSolution(PARTIDA.solution)).toBe(true);
  await render(<Partida />, { wrapper: GestureHandlerRootView });
  const empty = PARTIDA.givens.flatMap((given, i) =>
    given === null ? [i] : [],
  );
  expect(empty).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 16, 24, 32, 40, 48, 56]);
  await screen.findByText("49 de 64", {}, { timeout: 10_000 });
  await fireEvent(screen.getByTestId("board-well"), "layout", {
    nativeEvent: { layout: { width: 358, height: 602 } },
  });

  for (const index of empty) {
    await fireEvent(
      await screen.findByTestId(`cell-${index}`),
      "accessibilityAction",
      { nativeEvent: { actionName: String(PARTIDA.solution[index]) } },
    );
  }

  expect(
    await screen.findByText("Resolvido!", {}, { timeout: 10_000 }),
  ).toBeOnTheScreen();
});
