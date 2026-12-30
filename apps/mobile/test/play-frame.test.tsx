import { levelChoice } from "@miolos/play/free-play/choice";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import {
  readSettings,
  settingsFrom,
  writeSettings,
} from "@miolos/play/settings/settings";
import { light } from "@miolos/ui/tokens";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { use } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  Dimensions,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { nativePlatform } from "../src/platform/native-platform";
import { BoardWell } from "../src/play/board-well";
import { EndingStage } from "../src/play/ending-stage";
import { PlayFrame, type PlayReadouts } from "../src/play/play-frame";
import { squareGrid } from "../src/play/square-grid";
import { Stamp } from "../src/play/stamp";
import { SettingsSheet } from "../src/settings/settings-sheet";
import { BackLink } from "../src/ui/back-link";
import { Desk, DeskNotice, ScrollGrabs } from "../src/ui/desk";
import { Raised } from "../src/ui/raised";

jest.mock("../src/ui/raised", () => {
  const actual =
    jest.requireActual<typeof import("../src/ui/raised")>("../src/ui/raised");
  return { Raised: jest.fn(actual.Raised) };
});
jest.mock("../src/ui/back-link", () => {
  const actual = jest.requireActual<typeof import("../src/ui/back-link")>(
    "../src/ui/back-link",
  );
  return { ...actual, BackLink: jest.fn(actual.BackLink) };
});

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const copy = messages.play;
const REASON = "Na linha 1, dois 1 seguidos obrigam um 0 ao lado.";
const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");

const readouts = (patch: Partial<PlayReadouts> = {}): PlayReadouts => ({
  progress: "28 de 64",
  onUndo: null,
  onRedo: null,
  onReset: null,
  mistakesLeft: null,
  fullButWrong: false,
  hint: { used: 0, explain: null, cell: null, ready: true, onReveal: () => {} },
  ...patch,
});

const hinted = (used: number, cell = 0): Partial<PlayReadouts> => ({
  hint: { used, explain: REASON, cell, ready: true, onReveal: () => {} },
});

type FrameState = Parameters<typeof PlayFrame>[0]["state"];
const playing = (patch?: Partial<PlayReadouts>): FrameState => ({
  kind: "playing",
  readouts: readouts(patch),
});

const onLevel = jest.fn();
const LEVELS = [levelChoice("medio", onLevel)];

function Frame({
  game = "binairo",
  state,
  ...top
}: { readonly state: FrameState } & Partial<
  Pick<Parameters<typeof PlayFrame>[0], "game" | "picker" | "rules" | "clock">
>) {
  return (
    <PlayFrame game={game} choices={LEVELS} state={state} {...top}>
      <BoardWell
        game="binairo"
        belowHeight={72}
        below={<Text>digits</Text>}
        cellBox={(index, side) => squareGrid(8, 3, side).boxOf(index)}
        note={state.kind === "generating" ? "waiting" : undefined}
      >
        {(side) => <View testID="grid" style={{ width: side }} />}
      </BoardWell>
    </PlayFrame>
  );
}

const flat = (style: unknown): ViewStyle =>
  StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};

const styleOf = (testID: string) =>
  flat(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);

const layout = (testID: string, width: number, height: number) =>
  fireEvent(
    screen.getByTestId(testID, { includeHiddenElements: true }),
    "layout",
    { nativeEvent: { layout: { x: 0, y: 0, width, height } } },
  );

const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  jest.clearAllMocks();
  writeSettings(settingsFrom(undefined));
});

describe("play frame", () => {
  it("T-MOB-S273 playing shows progress, a live hint and the way back", async () => {
    const onReveal = jest.fn();
    const onUndo = jest.fn();
    await render(
      <Frame
        state={playing({
          onUndo,
          hint: { used: 1, explain: null, cell: null, ready: true, onReveal },
        })}
      />,
    );
    expect(screen.getByText("28 de 64")).toBeOnTheScreen();
    expect(screen.queryByLabelText(copy.mistakes.aria(3))).toBeNull();
    await fireEvent.press(button(copy.hint.available(2)));
    await fireEvent.press(button(copy.undo));
    expect(onReveal).toHaveBeenCalledTimes(1);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(button(copy.redo)).toBeDisabled();
    await fireEvent.press(screen.getByRole("radio", { name: "Nível: Leve" }));
    expect(onLevel).toHaveBeenCalledWith("leve");
    await fireEvent.press(
      screen.getByRole("link", { name: messages.freePlay.backToIndexAria }),
    );
    expect(router.dismissTo).toHaveBeenCalledWith("/modo-livre");
  });

  it("T-MOB-S273b sizes the board to the room it is given", async () => {
    await render(<Frame state={playing()} />);
    expect(screen.queryByTestId("grid")).toBeNull();
    await layout("board-well", 328, 398.5);
    expect(styleOf("grid").width).toBe(304.5);
    expect(styleOf("board-well").minHeight).toBe(352);
  });

  it("T-MOB-S273c generating keeps the level alive and hides the rest", async () => {
    await render(<Frame state={{ kind: "generating" }} />);
    await layout("board-well", 358, 600);
    expect(announce).toHaveBeenCalledWith(messages.freePlay.generating);
    expect(screen.getByText("waiting")).toBeOnTheScreen();
    expect(screen.queryByTestId("grid")).toBeNull();
    expect(screen.queryByText("digits")).toBeNull();
    expect(screen.queryByRole("button", { name: copy.undo })).toBeNull();
    expect(screen.queryByText(copy.hint.short)).toBeNull();
    expect(screen.getByRole("radio", { name: "Nível: Leve" })).toBeEnabled();
  });

  it("T-MOB-S273d frozen fades and greys the board and says so", async () => {
    const view = await render(<Frame state={playing({ mistakesLeft: 1 })} />);
    expect(screen.getByLabelText(copy.mistakes.aria(1))).toBeOnTheScreen();
    expect(styleOf("play-board").opacity).toBe(1);
    expect(styleOf("play-board")).not.toHaveProperty("filter");

    await view.rerender(<Frame state={playing({ mistakesLeft: 0 })} />);
    expect(styleOf("play-board")).toMatchObject({
      opacity: 0.55,
      filter: [{ grayscale: 0.6 }],
    });
    expect(screen.getByText(copy.mistakes.frozenShort)).toBeOnTheScreen();
    expect(screen.queryByText(copy.hint.short)).toBeNull();
    expect(announce.mock.calls).toEqual([[copy.mistakes.frozen]]);
  });
});

describe("a full grid that is wrong", () => {
  const text = copy.fullButWrong;
  const window = Dimensions.get("window");
  // What the slot takes from the column: its box less the overlap below it.
  const taken = () => {
    const { height, marginBottom } = styleOf("full-slot");
    return Number(height) + Number(marginBottom);
  };

  afterEach(() => {
    Dimensions.set({ window });
  });

  it.each([
    [1, 8],
    [2, 28],
  ])(
    "T-MOB-S1660 draws the line at font scale %d in a slot that keeps its height",
    async (fontScale, height) => {
      Dimensions.set({ window: { ...window, fontScale } });
      const view = await render(<Frame state={playing()} />);
      expect(screen.queryByText(text)).toBeNull();
      expect(taken()).toBe(height);

      await view.rerender(<Frame state={playing({ fullButWrong: true })} />);
      expect(taken()).toBe(height);
      const line = screen.getByText(text);
      expect(line).toHaveProp("numberOfLines", 1);
      expect(line).toHaveProp("adjustsFontSizeToFit", true);
      expect(flat(line.props.style)).toMatchObject({
        color: light.ink,
        lineHeight: 20,
      });
    },
  );

  it("T-MOB-S1660a says it once while the clock runs, and again when it comes back", async () => {
    const full = playing({ fullButWrong: true });
    const view = await render(<Frame state={full} clock={0} />);
    await view.rerender(<Frame state={full} clock={1000} />);
    await view.rerender(<Frame state={full} clock={2000} />);
    expect(announce.mock.calls).toEqual([[text]]);
    // Queries skip what a screen reader cannot reach.
    expect(screen.getByText(text)).toBeOnTheScreen();

    await view.rerender(<Frame state={playing()} />);
    expect(screen.queryByText(text)).toBeNull();
    await view.rerender(<Frame state={full} />);
    expect(announce.mock.calls).toEqual([[text], [text]]);
  });

  it("T-MOB-S1660b keeps the slot while the board waits, and has none in Campo Minado", async () => {
    const slot = () => screen.queryByTestId("full-slot");
    const view = await render(<Frame state={{ kind: "generating" }} />);
    expect(slot()).not.toBeNull();
    await view.rerender(<Frame game="minesweeper" state={playing()} />);
    expect(slot()).toBeNull();
  });
});

describe("picker and rules", () => {
  const { kicker, play } = messages.games.binairo;
  const openRules = () => fireEvent.press(button(copy.rulesAria));

  it("T-MOB-S631 keeps the game's kicker and rules without them", async () => {
    await render(<Frame state={playing()} />);
    expect(screen.getByText(kicker)).toBeOnTheScreen();
    await openRules();
    expect(screen.getByText(play.rules)).toBeOnTheScreen();
  });

  it("T-MOB-S632 shows the picker for the kicker, and leaves the rules to its owner", async () => {
    const onOpen = jest.fn();
    await render(
      <Frame
        state={{ kind: "generating" }}
        picker={<Text>picker</Text>}
        rules={{ open: false, onOpen }}
      />,
    );
    expect(screen.getByText("picker")).toBeOnTheScreen();
    expect(screen.queryByText(kicker)).toBeNull();
    await openRules();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(play.rules)).toBeNull();
  });

  it("T-MOB-S633 a move leaves the top row alone while the picker is the same", async () => {
    const picker = <Text>picker</Text>;
    const view = await render(<Frame state={playing()} picker={picker} />);
    jest.mocked(BackLink).mockClear();
    await view.rerender(
      <Frame state={playing({ progress: "29 de 64" })} picker={picker} />,
    );
    expect(screen.getByText("29 de 64")).toBeOnTheScreen();
    expect(BackLink).not.toHaveBeenCalled();
  });
});

describe("a game with a clock and no hint or undo", () => {
  const { flags, dialog } = messages.settings.games;
  const bare = () => {
    const { mistakesLeft, onReset, progress } = readouts({
      onReset: () => undefined,
    });
    return { mistakesLeft, onReset, progress, hint: null };
  };
  const RESET = messages.games.minesweeper.play.reset;
  const state: FrameState = {
    kind: "playing",
    readouts: { ...bare(), resetCopy: RESET },
  };

  it("T-MOB-S995 draws no hint button and no undo pair, and resets in the game's words", async () => {
    await render(
      <Frame game="minesweeper" state={state} rules="regras do app" />,
    );
    expect(screen.queryByText(copy.hint.short)).toBeNull();
    expect(screen.queryByRole("button", { name: copy.undo })).toBeNull();
    expect(screen.queryByRole("button", { name: copy.redo })).toBeNull();
    await fireEvent.press(button(RESET.label));
    expect(screen.getByText(RESET.question)).toBeOnTheScreen();
    expect(button(RESET.cancel)).toBeOnTheScreen();
    expect(button(RESET.label)).toBeOnTheScreen();
    await fireEvent.press(button(RESET.cancel));
    await fireEvent.press(button(copy.rulesAria));
    expect(screen.getByText("regras do app")).toBeOnTheScreen();
  });

  it("T-MOB-S996 shows the clock after the kicker, until the player hides it", async () => {
    await render(<Frame state={state} clock={65_400} />);
    const timer = () => screen.queryByRole("timer");
    expect(timer()).toHaveTextContent("01:05");
    expect(timer()).toHaveProp("accessibilityLabel", copy.timerAria("01:05"));
    expect(flat(timer()?.props.style)).toMatchObject({
      fontFamily: "InstrumentSans-500",
      fontSize: 20,
      fontVariant: ["tabular-nums"],
    });
    const row = timer()!.parent!.children;
    expect(row.at(-1)).toBe(timer());
    expect(row.at(-2)).toHaveTextContent(messages.games.binairo.kicker);

    await fireEvent.press(button(dialog.trigger));
    await fireEvent.press(
      screen.getByRole("switch", { name: flags.showClock.label }),
    );
    await fireEvent(screen.getByTestId("settings-modal"), "requestClose");
    expect(timer()).toBeNull();
  });

  it("T-MOB-S1210 leaves the reset out when the game has none", async () => {
    await render(
      <Frame
        state={{
          kind: "playing",
          readouts: { progress: "10 minas", mistakesLeft: null, hint: null },
        }}
      />,
    );
    expect(screen.queryByRole("button", { name: copy.reset.label })).toBeNull();
    expect(button(dialog.trigger)).toBeOnTheScreen();
  });

  it.each([
    ["minesweeper", false],
    ["binairo", true],
  ] as const)(
    "T-MOB-S1210a %s waits with its hint button: %s, and the row keeps its height",
    async (game, hinted) => {
      await render(
        <PlayFrame game={game} state={{ kind: "loading" }}>
          {null}
        </PlayFrame>,
      );
      const hint = screen.queryByText(copy.hint.short, {
        includeHiddenElements: true,
      });
      expect(hint !== null).toBe(hinted);
      expect(styleOf("controls").minHeight).toBe(44);
    },
  );

  it("T-MOB-S997 a tick renders neither the controls row nor the chips again", async () => {
    const view = await render(<Frame state={state} clock={0} />);
    jest.mocked(Raised).mockClear();
    await view.rerender(<Frame state={state} clock={1000} />);
    expect(screen.getByText("00:01")).toBeOnTheScreen();
    expect(Raised).not.toHaveBeenCalled();
  });
});

describe("the desk", () => {
  it("T-MOB-S998 lets a button work with the keyboard open, and counts a drag and the end of a glide", async () => {
    let grabs = { current: 0 };
    function Reader() {
      grabs = use(ScrollGrabs);
      return null;
    }
    await render(
      <Desk>
        <Reader />
      </Desk>,
    );
    const desk = screen.getByTestId("desk");
    expect(desk).toHaveProp("keyboardShouldPersistTaps", "handled");
    await fireEvent(desk, "scrollBeginDrag");
    expect(grabs.current).toBe(1);
    await fireEvent(desk, "momentumScrollEnd");
    expect(grabs.current).toBe(2);
  });
});

describe("reset", () => {
  it("T-MOB-S274 asks first, and covers the row while it asks", async () => {
    const onReset = jest.fn();
    await render(<Frame state={playing({ onReset })} />);

    await fireEvent.press(button(copy.reset.label));
    expect(onReset).not.toHaveBeenCalled();
    expect(screen.getByText(copy.reset.question)).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: copy.hint.available(3) }),
    ).toBeNull();

    await fireEvent.press(button(copy.reset.cancel));
    expect(screen.queryByText(copy.reset.question)).toBeNull();
    expect(onReset).not.toHaveBeenCalled();

    await fireEvent.press(button(copy.reset.label));
    await fireEvent.press(button(copy.reset.label));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(copy.reset.question)).toBeNull();
  });

  it("T-MOB-S274b is inert, and closes, with nothing to reset", async () => {
    const view = await render(
      <Frame state={playing({ onReset: () => undefined })} />,
    );
    await fireEvent.press(button(copy.reset.label));
    await view.rerender(<Frame state={playing()} />);
    expect(screen.queryByText(copy.reset.question)).toBeNull();
    expect(button(copy.reset.label)).toBeDisabled();
  });
});

describe("leaving the reset question", () => {
  const ask = async () => {
    const onReset = jest.fn();
    await render(<Frame state={playing({ onReset })} />);
    await fireEvent.press(button(copy.reset.label));
    return onReset;
  };

  it("T-MOB-S274c Android's Back closes it, and only while it is open", async () => {
    let back: (() => boolean | null | undefined) | null = null;
    const listen = jest
      .spyOn(BackHandler, "addEventListener")
      .mockImplementation((_type, handler) => {
        back = handler as typeof back;
        return { remove: () => (back = null) };
      });
    const onReset = await ask();
    let handled: boolean | null | undefined;
    await act(() => {
      handled = back?.();
    });

    expect(handled).toBe(true);
    expect(screen.queryByText(copy.reset.question)).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
    expect(back).toBeNull();
    listen.mockRestore();
  });

  it("T-MOB-S274d VoiceOver's escape closes it", async () => {
    const onReset = await ask();
    await fireEvent(screen.getByTestId("reset-confirm"), "accessibilityEscape");
    expect(screen.queryByText(copy.reset.question)).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
  });
});

describe("hint card", () => {
  const card = () =>
    screen.queryByTestId("hint-card", { includeHiddenElements: true });

  it("T-MOB-S275 announces the reason and points a card at the cell", async () => {
    await render(<Frame state={playing(hinted(1))} />);
    await layout("board-well", 358, 600);
    await layout("hint-card", 180, 76);
    expect(announce.mock.calls).toEqual([[REASON]]);
    const { left, top, opacity } = flat(card()?.parent?.props.style);
    // The first cell is 39.375 wide at (11, 96), so the card sits 8 below it.
    expect({ left, top, opacity }).toEqual({
      left: 11 + 39.375 / 2 - 16,
      top: 96 + 39.375 + 8,
      opacity: 1,
    });
  });

  it("T-MOB-S275b closes on any touch and returns with the next hint", async () => {
    const view = await render(<Frame state={playing(hinted(1))} />);
    await layout("board-well", 358, 600);
    await fireEvent(screen.getByTestId("play-frame"), "touchStart");
    expect(card()).toBeNull();
    await view.rerender(<Frame state={playing(hinted(1))} />);
    expect(card()).toBeNull();
    expect(announce).toHaveBeenCalledTimes(1);

    await view.rerender(<Frame state={playing(hinted(2, 9))} />);
    expect(card()).not.toBeNull();
    expect(announce).toHaveBeenCalledTimes(2);
  });
});

describe("settings", () => {
  const { flags } = messages.settings.games;

  it("T-MOB-S276 opens from the row, writes at once and survives a restart", async () => {
    await render(<Frame state={playing()} />);
    await fireEvent.press(button(messages.settings.games.dialog.trigger));
    const limit = screen.getByRole("switch", {
      name: flags.mistakeLimit.label,
    });
    expect(limit).not.toBeChecked();
    expect(screen.queryByText(flags.showClock.label)).toBeNull();

    await fireEvent.press(limit);
    await fireEvent.press(screen.getByRole("radio", { name: "0" }));
    expect(limit).toBeChecked();
    expect(screen.getByRole("radio", { name: "0" })).toBeChecked();
    const stored = nativePlatform.storage.open()?.getItem("miolos-settings");
    expect(settingsFrom(JSON.parse(stored ?? ""))).toMatchObject({
      mistakeLimit: true,
      games: { binairo: { firstValue: 0 } },
    });

    await fireEvent(screen.getByTestId("settings-modal"), "requestClose");
    expect(screen.queryByText(flags.mistakeLimit.label)).toBeNull();
  });

  it("T-MOB-S276b stacks a choice whose options are sentences", async () => {
    await render(
      <SettingsSheet game="nonogram" clock={false} onClose={() => undefined} />,
    );
    expect(
      flat(screen.getByLabelText(flags.lineCross.label).props.style)
        .flexDirection,
    ).toBe("column");
  });
});

describe("ending", () => {
  const stage = (over: boolean, won = true) => (
    <EndingStage over={over} won={won} ending={() => <Text>card</Text>}>
      {(glowing) => <Text>{glowing ? "glowing" : "board"}</Text>}
    </EndingStage>
  );

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });

  it("T-MOB-S277 a win glows for 1.2 s, then shows the card", async () => {
    const view = await render(stage(false));
    expect(screen.getByText("board")).toBeOnTheScreen();
    await view.rerender(stage(true));
    expect(screen.getByText("glowing")).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(1199));
    expect(screen.queryByText("card")).toBeNull();
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.getByText("card")).toBeOnTheScreen();
  });

  it("T-MOB-S277b a loss, reduced motion or the switch off skip the glow", async () => {
    const lost = await render(stage(true, false));
    expect(screen.getByText("card")).toBeOnTheScreen();
    await lost.unmount();

    writeSettings({ ...readSettings(), endAnimation: false });
    const off = await render(stage(true));
    expect(screen.getByText("card")).toBeOnTheScreen();
    await off.unmount();

    writeSettings(settingsFrom(undefined));
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(stage(true));
    expect(screen.getByText("card")).toBeOnTheScreen();
  });

  it("T-MOB-S277c the stamp bursts only when motion is allowed", async () => {
    const burst = () =>
      screen.queryByTestId(/^stamp-flourish/, { includeHiddenElements: true });
    const stamp = (
      <Stamp accent="binairo" outcome="won">
        Resolvido!
      </Stamp>
    );
    const view = await render(stamp);
    expect(burst()).not.toBeNull();
    await view.unmount();
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(stamp);
    expect(burst()).toBeNull();
  });

  it("T-MOB-S999 the losing stamp drops on its lower edge, rocks and raises four lines of dust", async () => {
    const stamp = (
      <Stamp accent="minesweeper" outcome="lost">
        Não deu!
      </Stamp>
    );
    const view = await render(stamp);
    const hidden = { includeHiddenElements: true };
    const rocked = (rotate: string, scale = 1) => ({
      transform: [{ scale }, { rotate }],
    });
    expect(styleOf("stamp")).toEqual({
      transformOrigin: "50% 100%",
      animationDuration: 1500,
      animationName: {
        "0%": {
          opacity: 0,
          ...rocked("0deg", 1.6),
          animationTimingFunction: cubicBezier(0.55, 0, 1, 0.45),
        },
        "26%": {
          opacity: 1,
          ...rocked("0deg"),
          animationTimingFunction: "ease-out",
        },
        "44%": rocked("-4deg"),
        "62%": rocked("2.5deg"),
        "80%": rocked("-1deg"),
        "100%": { opacity: 1, ...rocked("0deg") },
      },
    });
    const dust = screen.getAllByTestId("dust", hidden);
    // Unseen until it lands, and again once it has flown.
    expect(dust.map((line) => flat(line.props.style))).toEqual(
      ["165deg", "185deg", "355deg", "15deg"].map((rotate) => ({
        position: "absolute",
        bottom: "8%",
        left: "50%",
        width: "46%",
        height: 2,
        borderRadius: 1,
        backgroundColor: light.ink2,
        opacity: 0,
        transformOrigin: "0% 50%",
        animationDelay: 390,
        animationDuration: 500,
        animationTimingFunction: "ease-out",
        animationName: {
          from: {
            opacity: 0.9,
            transform: [{ rotate }, { translateX: "80%" }, { scaleX: 0.2 }],
          },
          to: {
            opacity: 0,
            transform: [{ rotate }, { translateX: "130%" }, { scaleX: 0.5 }],
          },
        },
      })),
    );
    expect(screen.queryByTestId("stamp-flourish-won", hidden)).toBeNull();
    await view.unmount();

    writeSettings({ ...readSettings(), endAnimation: false });
    await render(stamp);
    expect(screen.queryAllByTestId("dust", hidden)).toHaveLength(0);
    expect(styleOf("stamp")).not.toHaveProperty("animationName");
  });

  it("T-MOB-S1644 pads the page by the system bars and keeps a scrim under the status bar", async () => {
    await render(
      <SafeAreaInsetsContext value={{ top: 47, right: 0, bottom: 34, left: 0 }}>
        <DeskNotice value={<Text>aviso</Text>}>
          <Desk>
            <Text>página</Text>
          </Desk>
        </DeskNotice>
      </SafeAreaInsetsContext>,
    );
    expect(
      screen.getByTestId("desk").props.contentContainerStyle,
    ).toMatchObject({ paddingTop: 47, paddingBottom: 34 });
    const scrim = StyleSheet.flatten(
      screen.getByTestId("status-scrim").props.style as ViewStyle,
    );
    expect(scrim).toMatchObject({
      top: 0,
      height: 47,
      pointerEvents: "none",
      backgroundColor: light.paperDesk,
    });
    expect(scrim).not.toHaveProperty("backgroundImage");
    expect(screen.getByText("aviso")).toBeOnTheScreen();
  });
});
