import { drawFreeTermoWords } from "@miolos/games/termo-free";
import { splitKeyAria } from "@miolos/play/free-play/use-termo-variant";
import { messages } from "@miolos/play/i18n";
import { installPlatform } from "@miolos/play/platform";
import { settingsFrom, writeSettings } from "@miolos/play/settings/settings";
import { termoKeyAria } from "@miolos/play/termo/key-rows";
import { rowAria } from "@miolos/play/termo/row-view";
import { light } from "@miolos/ui/tokens";
import { fireEvent, screen, within } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { TermoFreeScreen } from "../src/free-play/termo-free-screen";
import { nativePlatform } from "../src/platform/native-platform";
import { feel } from "../src/play/haptics";
import { BackLink } from "../src/ui/back-link";
import { hidden, press } from "./sudoku-helpers";
import {
  byId,
  choose,
  deal,
  enter,
  erase,
  flat,
  guess,
  layout,
  name,
  open,
  start,
  styleById,
  type,
  wait,
} from "./termo-helpers";

jest.mock("@miolos/play/termo/row-view", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/termo/row-view")
  >("@miolos/play/termo/row-view");
  return { ...actual, rowAria: jest.fn(actual.rowAria) };
});
jest.mock("@miolos/play/termo/key-rows", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/termo/key-rows")
  >("@miolos/play/termo/key-rows");
  return { ...actual, termoKeyAria: jest.fn(actual.termoKeyAria) };
});
jest.mock("@miolos/play/free-play/use-termo-variant", () => {
  const actual = jest.requireActual<
    typeof import("@miolos/play/free-play/use-termo-variant")
  >("@miolos/play/free-play/use-termo-variant");
  return { ...actual, splitKeyAria: jest.fn(actual.splitKeyAria) };
});
jest.mock("../src/ui/back-link", () => {
  const actual = jest.requireActual<typeof import("../src/ui/back-link")>(
    "../src/ui/back-link",
  );
  return { ...actual, BackLink: jest.fn(actual.BackLink) };
});
jest.mock("../src/play/haptics", () => ({
  feel: jest.fn(),
  setHaptics: jest.fn(),
}));

jest.setTimeout(60_000);

installPlatform(nativePlatform);

const { play } = messages.games.termo;
const { variant: variantCopy, solved, error, generating } = messages.freePlay;
const MISSES = ["raios", "sutil", "longe", "fundo", "cinza"] as const;
const LEAD = 390;
const GLOW = 1200;

const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
const said = () => announce.mock.calls.map(([text]) => text);
const felt = () => jest.mocked(feel).mock.calls.map(([kind]) => kind);
const letters = (row: string) =>
  [0, 1, 2, 3, 4]
    .map((slot) => {
      const [text] = byId(`${row.replace("row", "tile")}-${slot}`).queryAll(
        (node) => node.props.allowFontScaling === false,
      );
      return text === undefined ? "." : (text.children[0] as string);
    })
    .join("");
const carets = () =>
  screen
    .getAllByRole("button")
    .filter(({ props }) => {
      const state = props.accessibilityState as { selected?: boolean };
      return state?.selected === true;
    })
    .map(({ props }) => props.testID as string);
const stamp = () => screen.queryByText(solved.stamp);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  writeSettings(settingsFrom(null));
});

afterEach(() => {
  jest.useRealTimers();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});

describe("typing", () => {
  it("T-MOB-S1080 a letter goes to the caret, and a tap moves the caret", async () => {
    await open();
    expect(carets()).toEqual(["tile-0-0-0"]);
    await type("te");
    expect(letters("row-0-0")).toBe("te...");
    expect(carets()).toEqual(["tile-0-0-2"]);
    await fireEvent.press(byId("tile-0-0-4"));
    expect(carets()).toEqual(["tile-0-0-4"]);
    await type("o");
    expect(letters("row-0-0")).toBe("te..o");
    expect(carets()).toEqual(["tile-0-0-2"]);
    expect(byId("tile-0-0-1")).toHaveProp("hitSlop", 1.5);
  });

  it("T-MOB-S1081 the erase key takes the last letter back", async () => {
    await open();
    await type("te");
    await erase();
    expect(letters("row-0-0")).toBe("t....");
    expect(carets()).toEqual(["tile-0-0-1"]);
  });

  it.each(["classico", "dueto"] as const)(
    "T-MOB-S1082 a letter renders no judged row, no key and no top row again on the %s board",
    async (variant) => {
      await open(variant);
      await guess("termo");
      jest.mocked(rowAria).mockClear();
      jest.mocked(termoKeyAria).mockClear();
      jest.mocked(splitKeyAria).mockClear();
      jest.mocked(BackLink).mockClear();
      await type("ma");
      expect(letters("row-0-1")).toBe("ma...");
      expect(rowAria).not.toHaveBeenCalled();
      expect(termoKeyAria).not.toHaveBeenCalled();
      expect(splitKeyAria).not.toHaveBeenCalled();
      expect(BackLink).not.toHaveBeenCalled();
    },
  );

  it.each(["classico", "dueto"] as const)(
    "T-MOB-S1111 a judged word renders no older row again on the %s board",
    async (variant) => {
      await open(variant);
      await guess("termo");
      await guess("manga");
      jest.mocked(rowAria).mockClear();
      await guess("fundo");
      const rows = jest.mocked(rowAria).mock.calls.map(([{ row }]) => row);
      expect([...new Set(rows)]).toEqual([2]);
    },
  );

  it("T-MOB-S1083 a word is shown waiting before it is shown judged", async () => {
    for (const variant of ["classico", "dueto"] as const) {
      await open(variant);
      jest.mocked(rowAria).mockClear();
      await guess("termo");
      const states = jest
        .mocked(rowAria)
        .mock.calls.filter(([{ row }]) => row === 0)
        .map(([{ judged, held }]) => judged?.guess ?? `${held}?`);
      expect([...new Set(states)]).toEqual(["termo?", "termo"]);
      await screen.unmount();
    }
  });
});

describe("a refused word", () => {
  it("T-MOB-S1084 stays on the row, under a line that says why", async () => {
    await open();
    expect(byId("notice").children).toEqual([]);
    await guess("xadre");
    expect(letters("row-0-0")).toBe("xadre");
    const line = within(byId("notice")).getByText(play.notInList);
    expect(flat(line.props.style)).toEqual({
      fontFamily: "InstrumentSans-400",
      fontSize: 13,
      lineHeight: 18,
      includeFontPadding: false,
      flexShrink: 1,
      paddingHorizontal: 8,
      textAlign: "center",
      color: light.ink2,
    });
    await erase(5);
    await guess("termo");
    expect(byId("notice").children).toEqual([]);
  });

  it("T-MOB-S1085 is spoken again when it is refused again", async () => {
    await open();
    await guess("xadre");
    await enter();
    expect(said().filter((text) => text === play.notInList)).toHaveLength(2);
  });
});

describe("the end of a game", () => {
  it("T-MOB-S1086 a win glows from the last letter once the reveal is over", async () => {
    await open();
    await guess("termo", "imune");
    const shine = (id: string) => styleById(id);
    expect(shine("tile-0-1-4")).toMatchObject({
      animationDelay: LEAD,
      animationDuration: 500,
      animationTimingFunction: "ease-in-out",
      animationName: { "40%": { backgroundColor: light.accentTermo } },
    });
    // The first tile of the last row is the farthest from there.
    expect(shine("tile-0-5-0").animationDelay).toBe(LEAD + 700);
    const [text] = byId("tile-0-0-0").queryAll(
      (node) => node.props.allowFontScaling === false,
    );
    expect(flat(text!.props.style)).toMatchObject({
      animationDelay: shine("tile-0-0-0").animationDelay,
      animationName: { "40%": { color: light.paperDesk } },
    });
    expect(stamp()).toBeNull();
    await wait(LEAD + GLOW - 1);
    expect(stamp()).toBeNull();
    await wait(1);
    expect(stamp()).toBeOnTheScreen();
  });

  it("T-MOB-S1087 the glow of two boards starts on the first one's last word", async () => {
    await open("dueto");
    await guess("imune", "anzol");
    expect(styleById("tile-0-0-4").animationDelay).toBe(LEAD);
    const delays = screen
      .getAllByTestId(/^tile-/)
      .map(({ props }) => flat(props.style).animationDelay as number);
    expect(delays).toHaveLength(70);
    expect(Math.max(...delays)).toBe(LEAD + 700);
    expect(styleById("tile-1-6-4").animationDelay).toBe(LEAD + 700);
  });

  it("T-MOB-S1088 a win goes straight to its card with reduced motion", async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await open();
    await guess("imune");
    expect(stamp()).toBeOnTheScreen();
  });

  it("T-MOB-S1089 Clássico's card shows the board and the word, and deals again", async () => {
    await open();
    await guess("termo", "imune");
    await wait(LEAD + GLOW);
    expect(screen.getByText("Modo livre · Termo")).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(6);
    expect(letters("row-0-1")).toBe("imune");
    expect(styleById("tile-0-0-0").width).toBeCloseTo(37.6);
    const lead = screen.getByText(solved.wordLead);
    expect(flat(lead.props.style)).toEqual({
      fontFamily: "InstrumentSans-400",
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
      includeFontPadding: false,
      color: light.ink2,
    });
    expect(flat(lead.parent!.props.style)).toEqual({
      alignItems: "center",
      gap: 4,
      marginTop: 24,
    });
    expect(flat(screen.getByText("imune").props.style)).toEqual({
      fontFamily: "Fraunces-600-26",
      fontSize: 34,
      lineHeight: 51,
      letterSpacing: 2.04,
      includeFontPadding: false,
      color: light.ink,
    });
    await fireEvent.press(screen.getByText(solved.again.termo));
    expect(stamp()).toBeNull();
    await deal();
    expect(letters("row-0-0")).toBe(".....");
    expect(carets()).toEqual(["tile-0-0-0"]);
  });

  it("T-MOB-S1090 a loss goes straight to the card with the word", async () => {
    await open();
    await guess(...MISSES, "termo");
    expect(screen.getByText(solved.lostStamp)).toBeOnTheScreen();
    expect(screen.getByText("imune")).toBeOnTheScreen();
    expect(letters("row-0-5")).toBe("termo");
    expect(screen.queryByText(solved.wordsLead)).toBeNull();
  });

  it("T-MOB-S1091 a variant's card names it, with its boards and every word", async () => {
    await open("quarteto");
    await guess("termo", "manga", "imune", "anzol", ...MISSES);
    expect(screen.getByText(solved.lostStamp)).toBeOnTheScreen();
    expect(screen.getByText("Modo livre · Termo · Quarteto")).toBeOnTheScreen();
    expect(screen.getByText(solved.wordsLead)).toBeOnTheScreen();
    const words = ["imune", "anzol", "vejam", "odeia"];
    for (const word of words) {
      expect(screen.getByText(word)).toBeOnTheScreen();
    }
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(36);
    expect(styleById("tile-3-8-4").width).toBeCloseTo(19.2);
    expect(name("row-1-3")).toMatch(/^palavra 2 de 4, tentativa 4 de 9: /);
  });
});

describe("more than one word", () => {
  it("T-MOB-S1092 a guess is judged on every board, and a found one closes", async () => {
    await open("dueto");
    await guess("termo", "imune");
    expect(letters("row-0-1")).toBe("imune");
    expect(letters("row-1-1")).toBe("imune");
    expect(styleById("tile-0-1-0").backgroundColor).toBe(light.accentTermo);
    expect(styleById("tile-1-1-0").backgroundColor).toBe(light.paperTint);
    await type("an");
    expect(letters("row-0-2")).toBe(".....");
    expect(letters("row-1-2")).toBe("an...");
    expect(name("row-0-2")).toBe("palavra 1 de 2, tentativa 3 de 7, vazia");
  });

  it("T-MOB-S1093 only the first open board has the caret", async () => {
    await open("quarteto");
    expect(carets()).toEqual(["tile-0-0-0"]);
    await guess("imune");
    expect(carets()).toEqual(["tile-1-1-0"]);
    expect(byId("tile-2-1-0").props.accessibilityRole).toBeUndefined();
  });

  it("T-MOB-S1094 finding them all is a win", async () => {
    await open("quarteto");
    await guess("imune", "anzol", "vejam", "odeia");
    await wait(LEAD + GLOW);
    expect(stamp()).toBeOnTheScreen();
  });
});

describe("a screen reader", () => {
  it("T-MOB-S1095 reads a row as one element, and the current one as five buttons", async () => {
    await open();
    await guess("termo");
    for (const [row, label] of [
      [0, "tentativa 1 de 6: t"],
      [2, "tentativa 3 de 6, vazia"],
    ] as const) {
      expect(byId(`row-0-${row}`)).toHaveProp("accessible", true);
      expect(name(`row-0-${row}`)).toContain(label);
      expect(byId(`tile-0-${row}-0`).props.accessible).toBeUndefined();
    }
    expect(byId("row-0-1").props.accessible).toBeUndefined();
    await type("m");
    expect([0, 1, 2].map((slot) => name(`tile-0-1-${slot}`))).toEqual([
      "letra 1 de 5: m",
      "tentativa 2 de 6, sua vez, letra 2 de 5: vazia",
      "letra 3 de 5: vazia",
    ]);
    expect(byId("tile-0-1-0")).toHaveProp("accessibilityRole", "button");
  });

  it("T-MOB-S1096 is told which word a row belongs to", async () => {
    await open("dueto");
    expect(name("tile-0-0-0")).toBe(
      "palavra 1 de 2, tentativa 1 de 7, sua vez, letra 1 de 5: vazia",
    );
    expect(name("tile-0-0-1")).toBe("letra 2 de 5: vazia");
    expect(byId("row-1-0")).toHaveProp("accessible", true);
    expect(name("row-1-0")).toBe("palavra 2 de 2, tentativa 1 de 7, sua vez");
  });

  it("T-MOB-S1097 hears a letter, its erasure and the judged row", async () => {
    await open();
    expect(said()).toEqual([]);
    await type("termo");
    await erase();
    await type("o");
    await enter();
    expect(said().slice(0, 1)).toEqual(["t, 1 de 5"]);
    expect(said()).toContain("o apagada, 5 de 5");
    expect(said().at(-1)).toBe(name("row-0-0"));
  });

  it("T-MOB-S1098 hears what a key's letter has done, on each board", async () => {
    await open();
    await guess("termo");
    expect(name("key-t")).toBe(play.keyboard.letterStateAria("t", "absent"));
    expect(name("key-q")).toBe(play.keyboard.letterAria("q"));
    expect(name("key-enter")).toBe(play.keyboard.enterAria);
    expect(name("key-erase")).toBe(play.keyboard.eraseAria);
    await choose("dueto");
    await deal("dueto");
    await guess("termo");
    expect(name("key-e")).toBe(
      variantCopy.letterAria("e", ["present", "absent"]),
    );
    expect(name("key-t")).toBe(
      variantCopy.letterAria("t", ["absent", "absent"]),
    );
    expect(name("key-enter")).toBe(play.keyboard.enterAria);
  });
});

describe("the frame", () => {
  it("T-MOB-S1099 counts the tries at the right of the top row", async () => {
    await open();
    await guess("termo", "manga");
    const count = screen.getByText("2 de 6");
    expect(count).toHaveProp("accessibilityLabel", "2 de 6 tentativas");
    expect(flat(count.props.style)).toEqual({
      fontFamily: "InstrumentSans-400",
      fontSize: 13,
      lineHeight: 20,
      includeFontPadding: false,
      fontVariant: ["tabular-nums"],
      color: light.ink2,
    });
    const row = count.parent!.children;
    expect(row).toHaveLength(3);
    expect(row[2]).toBe(count);
    await choose("quarteto");
    await deal("quarteto");
    expect(screen.getByText("0 de 9")).toBeOnTheScreen();
  });

  it("T-MOB-S1100 has a title for one or two words and none for four", async () => {
    await open();
    const title = () => screen.queryByRole("header", { name: play.title });
    expect(flat(title()!.parent!.parent!.props.style)).toEqual({
      marginTop: 13,
      marginBottom: 7,
    });
    await choose("dueto");
    await deal("dueto");
    expect(title()).toBeOnTheScreen();
    await choose("quarteto");
    await deal("quarteto");
    expect(title()).toBeNull();
    expect(screen.queryByLabelText(messages.play.rulesAria)).toBeNull();
    const [top, well] = byId("play-frame").children;
    expect(typeof top).toBe("object");
    expect(well).toBe(byId("board-well"));
  });

  it("T-MOB-S1101 the (i) opens the rules of the variant being played", async () => {
    await open();
    await press(messages.play.rulesAria);
    expect(screen.getByText(play.rules)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("rules-backdrop", hidden));
    expect(screen.queryByText(play.rules)).toBeNull();
    await choose("dueto");
    await deal("dueto");
    await press(messages.play.rulesAria);
    expect(screen.getByText(variantCopy.rules.dueto)).toBeOnTheScreen();
  });

  it("T-MOB-S1102 the picker names the variant and says what each one asks", async () => {
    await open();
    await press(variantCopy.triggerAria("Clássico"));
    expect(screen.getByText(variantCopy.rules.classico)).toBeOnTheScreen();
    expect(
      screen
        .getAllByRole("radio")
        .map(({ props }) => props.accessibilityLabel as string),
    ).toEqual(["Clássico", "Dueto", "Quarteto"].map(variantCopy.aria));
    await press(variantCopy.aria("Quarteto"));
    await deal("quarteto");
    expect(
      screen.getByLabelText(variantCopy.triggerAria("Quarteto")),
    ).toBeOnTheScreen();
  });
});

describe("while the words are drawn", () => {
  it("T-MOB-S1103 shows the variant's empty boards and a dead keyboard, and no note", async () => {
    await open();
    await choose("quarteto");
    await layout("quarteto");
    expect(screen.queryAllByTestId(/^row-/)).toEqual([]);
    expect(screen.getAllByTestId(/^row-/, hidden)).toHaveLength(36);
    expect(screen.queryByTestId("keyface-q")).toBeNull();
    expect(byId("keyface-q")).toBeOnTheScreen();
    expect(screen.queryByTestId("key-q", hidden)).toBeNull();
    expect(styleById("board-card").width).toBeCloseTo(317.46);
    expect(styleById("notice").minHeight).toBe(2 * 28);
    expect(styleById("termo-keyboard").marginTop).toBe(0);
    expect(byId("board-well").parent).toBe(byId("play-frame"));
    expect(screen.getByText("0 de 9")).toBeOnTheScreen();
    expect(screen.queryByText(generating)).toBeNull();
    await wait(50);
    expect(screen.getByTestId("key-q")).toBeOnTheScreen();
  });

  it("T-MOB-S1104 of two quick choices the last one is played", async () => {
    await open();
    await choose("quarteto");
    await choose("dueto");
    await deal("dueto");
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(14);
  });

  it("T-MOB-S1105 offers another try when no word came", async () => {
    const generate = jest.fn(drawFreeTermoWords).mockImplementationOnce(() => {
      throw new Error("no words");
    });
    const deps = { pickSeed: () => 487, generate };
    await start(<TermoFreeScreen deps={deps} />);
    await wait(50);
    const card = screen.getByText(error.title).parent!.parent!.parent!;
    expect(flat(card.parent!.props.style)).toEqual({
      flex: 1,
      justifyContent: "center",
    });
    expect(screen.queryByTestId("board-well", hidden)).toBeNull();
    await fireEvent.press(screen.getByText(error.retry));
    await wait(50);
    expect(screen.queryByText(error.title)).toBeNull();
    expect(screen.getByTestId("key-q")).toBeOnTheScreen();
  });

  it("T-MOB-S1106 draws its own words when none are given", async () => {
    await start(<TermoFreeScreen />);
    await deal();
    await guess("termo");
    expect(name("row-0-0")).toMatch(/^tentativa 1 de 6: t/);
  });
});

describe("what the hand feels", () => {
  it("T-MOB-S1107 a tick for each change of the letters, and one buzz for each refusal", async () => {
    await open();
    expect(felt()).toEqual([]);
    await type("xa");
    await erase();
    expect(felt()).toEqual(["tick", "tick", "tick"]);
    await fireEvent.press(byId("tile-0-0-4"));
    expect(felt()).toHaveLength(3);
    await fireEvent.press(byId("tile-0-0-1"));
    await type("adre");
    jest.mocked(feel).mockClear();
    await enter();
    await enter();
    expect(felt()).toEqual(["wrong", "wrong"]);
    await erase();
    expect(felt().slice(2)).toEqual(["tick"]);
  });

  it("T-MOB-S1108 sending a word ticks once, a win and a loss feel their own", async () => {
    await open();
    await type("termo");
    jest.mocked(feel).mockClear();
    await enter();
    expect(felt()).toEqual(["tick"]);
    await type("imune");
    jest.mocked(feel).mockClear();
    await enter();
    expect(felt()).toEqual(["tick", "won"]);
    await wait(LEAD + GLOW);
    await fireEvent.press(screen.getByText(solved.again.termo));
    await deal();
    await guess("termo", ...MISSES.slice(1));
    await type("manga");
    jest.mocked(feel).mockClear();
    await enter();
    expect(felt()).toEqual(["tick", "wrong"]);
  });
});

describe("the flows' Termo", () => {
  it("T-MOB-S1109 draws the words the device flows name", () => {
    expect(drawFreeTermoWords(487, 1)).toEqual(["imune"]);
    expect(drawFreeTermoWords(487, 2)).toEqual(["imune", "anzol"]);
    expect(drawFreeTermoWords(487, 4)).toEqual([
      "imune",
      "anzol",
      "vejam",
      "odeia",
    ]);
  });
});
