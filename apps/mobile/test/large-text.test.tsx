import { render, renderHook, screen } from "@testing-library/react-native";
import { Dimensions, Platform } from "react-native";

import { AnimatedBoardText, BoardText, Text, useTextFit } from "../src/ui/text";
import { type } from "../src/ui/type";
import { flat } from "./open-screen";

const window = Dimensions.get("window");
const sized = (width: number, fontScale: number) => {
  Dimensions.set({ window: { ...window, width, fontScale } });
};

afterEach(() => {
  Dimensions.set({ window });
  jest.restoreAllMocks();
});

const drawn = (words: string) => flat(screen.getByText(words));

it("T-MOB-S1762 text grows to twice its size and board text never grows", async () => {
  await render(
    <>
      <Text>reading</Text>
      <BoardText>board</BoardText>
      <AnimatedBoardText>moving</AnimatedBoardText>
    </>,
  );
  expect(screen.getByText("reading")).toHaveProp("maxFontSizeMultiplier", 2);
  expect(screen.getByText("board")).toHaveProp("allowFontScaling", false);
  expect(screen.getByText("moving")).toHaveProp("allowFontScaling", false);
});

it.each([
  ["android", 2, undefined],
  ["android", 1.15, undefined],
  ["android", 1, 24],
  ["ios", 2, 24],
] as const)(
  "T-MOB-S1762a on %s at %d a tight line height is %s, and a loose one stays",
  async (os, fontScale, height) => {
    jest.replaceProperty(Platform, "OS", os);
    sized(360, fontScale);
    await render(
      <>
        <Text style={type.cardTitle}>tight</Text>
        <Text style={[type.body, { marginTop: 4 }]}>loose</Text>
        <Text style={[type.note, { fontSize: 15, lineHeight: 19.5 }]}>
          exactly 1.3
        </Text>
        <Text style={{ lineHeight: 16 }}>sizeless</Text>
      </>,
    );
    expect(drawn("tight")).toMatchObject({ fontSize: 20 });
    expect(drawn("tight").lineHeight).toBe(height);
    expect(drawn("loose").lineHeight).toBe(type.body.lineHeight);
    expect(drawn("exactly 1.3").lineHeight).toBe(19.5);
    expect(drawn("sizeless").lineHeight).toBe(16);
  },
);

it.each([
  [360, 1, 1, false],
  [402, 1.353, 1.353, true],
  [430, 1.353, 1.353, false],
  [360, 2, 2, true],
  [750, 3, 2, false],
  [360, 3, 2, true],
  [311, 1, 1, true],
  [312, 1, 1, false],
])(
  "T-MOB-S1763 %d wide at %d reads as %d, stacked %s",
  async (width, fontScale, scale, stacked) => {
    sized(width, fontScale);
    const { result } = await renderHook(useTextFit);
    expect(result.current).toEqual({ scale, stacked });
  },
);
