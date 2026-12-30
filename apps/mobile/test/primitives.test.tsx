import { inkOnAccent } from "@miolos/ui/accents";
import { KEY_GLYPHS } from "@miolos/ui/key-glyphs";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, render, screen } from "@testing-library/react-native";
import {
  StyleSheet,
  useColorScheme,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { alpha } from "../src/theme";
import { Button } from "../src/ui/button";
import { ChipGroup } from "../src/ui/chip-group";
import { KeyGlyph } from "../src/ui/key-glyph";
import { PaperTag } from "../src/ui/paper-tag";
import { PlayTitle } from "../src/ui/play-title";
import { Raised } from "../src/ui/raised";
import { Switch } from "../src/ui/switch";

const styleOf = (element: ReturnType<typeof screen.getByTestId>) =>
  StyleSheet.flatten(element.props.style as StyleProp<ViewStyle & TextStyle>);

const style = (testID: string) => styleOf(screen.getByTestId(testID));

const press = (target: ReturnType<typeof screen.getByRole>) =>
  fireEvent(target, "responderGrant", {
    persist: () => undefined,
    nativeEvent: { timestamp: 0, touches: [], changedTouches: [] },
    currentTarget: { measure: () => undefined },
  });

// The first render of a file loads React Native cold, slow beside the full gate.
jest.setTimeout(60_000);

describe("press travel", () => {
  it.each([
    [
      "T-MOB-S1 Button travels 1px",
      1,
      () => (
        <Button
          variant="accent"
          accent="sudoku"
          label="Jogar"
          onPress={() => undefined}
        />
      ),
    ],
    [
      "T-MOB-S2 PaperTag travels 2px",
      2,
      () => <PaperTag kind="undo" label="Jogar" onPress={() => undefined} />,
    ],
  ])("%s", async (_name, travel, element) => {
    await render(element());
    expect(style("raised-face")?.transform).toEqual([
      { translateX: 0 },
      { translateY: 0 },
    ]);

    await press(screen.getByRole("button", { name: "Jogar" }));

    expect(style("raised-face")?.transform).toEqual([
      { translateX: travel },
      { translateY: travel },
    ]);
  });

  it("T-MOB-S3 transitions only when motion is allowed", async () => {
    const face = (
      <Raised offset={3} shadowColor={light.line}>
        {null}
      </Raised>
    );
    const view = await render(face);
    expect(style("raised-face")).toMatchObject({
      transitionProperty: "transform",
      transitionDuration: 150,
    });

    jest.mocked(useReducedMotion).mockReturnValue(true);
    await view.rerender(
      <Raised offset={3} shadowColor={light.ink}>
        {null}
      </Raised>,
    );
    expect(style("raised-face")).not.toHaveProperty("transitionProperty");
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });
});

describe("Button", () => {
  it("T-MOB-S4 disabled blocks the press and drops the shadow", async () => {
    const onPress = jest.fn();
    await render(
      <Button
        variant="accent"
        accent="sudoku"
        label="Dica"
        disabled
        onPress={onPress}
      />,
    );
    const button = screen.getByRole("button", { name: "Dica" });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
    expect(screen.queryByTestId("raised-shadow")).toBeNull();
  });

  it("T-MOB-S5 labels an accent fill with its own ink", async () => {
    expect(inkOnAccent.nonogram).toBe("paperCard");
    await render(
      <Button
        variant="accent"
        accent="nonogram"
        label="Dica"
        onPress={() => undefined}
      />,
    );
    expect(styleOf(screen.getByText("Dica"))?.color).toBe(light.paperCard);
    expect(style("raised-shadow")?.backgroundColor).toBe(
      alpha(light.accentNonogram, 0.25),
    );
    expect(alpha(dark.ink, 0.5)).toBe("#EAE3D580");
  });
});

describe("dark theme", () => {
  it("T-MOB-S23 draws the night palette when the phone is dark", async () => {
    jest.mocked(useColorScheme).mockReturnValue("dark");
    await render(
      <Switch
        checked
        label="Ligado"
        accessibilityLabel="Erros"
        onToggle={() => undefined}
      />,
    );
    expect(style("raised-face")?.backgroundColor).toBe(dark.ink);
    expect(style("switch-knob")?.backgroundColor).toBe(dark.paperCard);
    expect(styleOf(screen.getByText("Ligado"))?.color).toBe(dark.ink);
    jest.mocked(useColorScheme).mockReturnValue("light");
  });
});

describe("PaperTag", () => {
  it("T-MOB-S6 goes flat and inert when disabled", async () => {
    const onPress = jest.fn();
    await render(
      <PaperTag kind="redo" label="Refazer" disabled onPress={onPress} />,
    );
    const tag = screen.getByRole("button", { name: "Refazer" });
    await fireEvent.press(tag);
    expect(onPress).not.toHaveBeenCalled();
    expect(tag).toBeDisabled();
    expect(screen.queryByTestId("raised-shadow")).toBeNull();
  });
});

describe("KeyGlyph", () => {
  it("T-MOB-S635 draws the site's path in the ink and size it is given", async () => {
    await render(<KeyGlyph name="pencil" size={25} color={light.ink} />);
    expect(screen.toJSON()).toMatchObject({
      props: { width: 25, height: 25, vbWidth: 24, vbHeight: 24 },
      children: [
        {
          children: [
            { props: { d: KEY_GLYPHS.pencil, fill: null, strokeWidth: 2 } },
          ],
        },
      ],
    });
  });
});

describe("Switch", () => {
  it("T-MOB-S7 is a switch that reports the next state", async () => {
    const onToggle = jest.fn();
    await render(
      <Switch
        checked={false}
        label="Desligado"
        accessibilityLabel="Erros"
        onToggle={onToggle}
      />,
    );
    const control = screen.getByRole("switch", { name: "Erros" });
    expect(control).not.toBeChecked();
    await fireEvent.press(control);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("T-MOB-S8 blocks the press when disabled", async () => {
    const onToggle = jest.fn();
    await render(
      <Switch
        checked
        label="Ligado"
        accessibilityLabel="Erros"
        disabled
        onToggle={onToggle}
      />,
    );
    const control = screen.getByRole("switch", { name: "Erros" });
    expect(control).toBeChecked();
    await fireEvent.press(control);
    expect(onToggle).not.toHaveBeenCalled();
  });
});

describe("Switch without colour", () => {
  const draw = (checked: boolean, disabled = false) =>
    render(
      <Switch
        checked={checked}
        label="Ligado"
        accessibilityLabel="Erros"
        disabled={disabled}
        onToggle={() => undefined}
      />,
    );

  it.each([
    [false, "flex-start"],
    [true, "flex-end"],
  ])(
    "T-MOB-S1700 puts the knob by the state (checked %s)",
    async (checked, side) => {
      await draw(checked);
      expect(style("raised-face")?.alignItems).toBe(side);
      expect(style("raised-face")?.borderStyle).toBe("solid");
      expect(screen.getByTestId("raised-shadow")).toBeOnTheScreen();
    },
  );

  it("T-MOB-S1701 dashes the track and drops its shadow when disabled", async () => {
    await draw(true, true);
    expect(style("raised-face")?.borderStyle).toBe("dashed");
    expect(screen.queryByTestId("raised-shadow")).toBeNull();
    expect(style("raised-face")?.alignItems).toBe("flex-end");
    expect(style("raised-face")?.backgroundColor).toBe(light.paperCard);
    expect(style("switch-knob")?.backgroundColor).toBe(light.ink);
  });
});

describe("ChipGroup", () => {
  it("T-MOB-S9 is a radio group with one checked chip", async () => {
    const onSelect = jest.fn();
    await render(
      <ChipGroup
        label="Nível"
        accent="sudoku"
        selected="easy"
        options={[
          { key: "easy", label: "Fácil" },
          {
            key: "hard",
            label: "Difícil",
            accessibilityLabel: "Nível difícil",
          },
        ]}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByLabelText("Nível").props.accessibilityRole).toBe(
      "radiogroup",
    );
    expect(screen.getByRole("radio", { name: "Fácil" })).toBeChecked();
    const hard = screen.getByRole("radio", { name: "Nível difícil" });
    expect(hard).not.toBeChecked();
    await fireEvent.press(hard);
    expect(onSelect).toHaveBeenCalledWith("hard");
  });
});

describe("PlayTitle", () => {
  it("T-MOB-S960 keeps the (i) out of the row's baseline height", async () => {
    await render(
      <PlayTitle
        title="Sudoku"
        rules="Uma vez cada."
        rulesLabel="Regras"
        accent="sudoku"
      />,
    );
    expect(screen.getByText("i")).toHaveStyle({ position: "absolute" });
  });

  it("T-MOB-S10 opens the rules from the (i) and closes them", async () => {
    await render(
      <PlayTitle
        title="Sudoku"
        rules="Uma vez cada."
        rulesLabel="Regras"
        accent="sudoku"
      />,
    );
    const info = screen.getByRole("button", { name: "Regras" });
    expect(screen.queryByText("Uma vez cada.")).toBeNull();

    await fireEvent.press(info);
    expect(screen.getByText("Uma vez cada.")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByTestId("rules-backdrop", { includeHiddenElements: true }),
    );
    expect(screen.queryByText("Uma vez cada.")).toBeNull();

    await fireEvent.press(info);
    await fireEvent(screen.getByTestId("rules-modal"), "requestClose");
    expect(screen.queryByText("Uma vez cada.")).toBeNull();
  });
});
