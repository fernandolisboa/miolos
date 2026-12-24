import { variantChoice } from "@miolos/play/free-play/choice";
import { messages } from "@miolos/play/i18n";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import { VariantSheet, VariantTrigger } from "../src/free-play/variant-picker";

jest.setTimeout(60_000);

const { variant: copy, sudokuVariant: names } = messages.freePlay;
const VARIANTS = ["classic", "diagonal", "irregular"] as const;
type Variant = (typeof VARIANTS)[number];

const onVariant = jest.fn();

function Picker() {
  const [variant, setVariant] = useState<Variant>("classic");
  const [open, setOpen] = useState(false);
  return (
    <>
      <VariantTrigger
        name={names[variant]}
        open={open}
        onPress={() => {
          setOpen(true);
        }}
      />
      <VariantSheet
        game="sudoku"
        choice={variantChoice(VARIANTS, names, variant, (next) => {
          onVariant(next);
          setVariant(next);
        })}
        rules={names.rules[variant]}
        visible={open}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

const trigger = (name: string) =>
  screen.getByRole("button", {
    name: copy.triggerAria(name),
    includeHiddenElements: true,
  });
const chip = (name: string) =>
  screen.getByRole("radio", { name: copy.aria(name) });
const rules = (variant: Variant) => screen.queryByText(names.rules[variant]);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("variant picker", () => {
  it("T-MOB-S628 opens the options and the rules of the current variant", async () => {
    await render(<Picker />);
    expect(rules("classic")).toBeNull();
    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(trigger(names.classic)).toBeCollapsed();

    await fireEvent.press(trigger(names.classic));
    expect(trigger(names.classic)).toBeExpanded();
    expect(rules("classic")).toBeOnTheScreen();
    expect(screen.getByLabelText(copy.label).props.accessibilityRole).toBe(
      "radiogroup",
    );
    expect(chip(names.classic)).toBeChecked();
    expect(chip(names.diagonal)).not.toBeChecked();
    expect(chip(names.irregular)).not.toBeChecked();
  });

  it("T-MOB-S629 a choice closes the sheet, and the next one shows its rules", async () => {
    await render(<Picker />);
    await fireEvent.press(trigger(names.classic));
    await fireEvent.press(chip(names.irregular));
    expect(onVariant.mock.calls).toEqual([["irregular"]]);
    expect(screen.queryAllByRole("radio")).toEqual([]);

    await fireEvent.press(trigger(names.irregular));
    expect(chip(names.irregular)).toBeChecked();
    expect(rules("irregular")).toBeOnTheScreen();
    expect(rules("classic")).toBeNull();
  });

  it.each([
    [
      "the scrim",
      () =>
        fireEvent.press(
          screen.getByTestId("variant-backdrop", {
            includeHiddenElements: true,
          }),
        ),
    ],
    [
      "Android's Back",
      () => fireEvent(screen.getByTestId("variant-modal"), "requestClose"),
    ],
    [
      "VoiceOver's escape",
      () =>
        fireEvent(screen.getByTestId("variant-sheet"), "accessibilityEscape"),
    ],
  ])("T-MOB-S630 %s closes it without choosing", async (_name, close) => {
    await render(<Picker />);
    await fireEvent.press(trigger(names.classic));
    await close();
    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(onVariant).not.toHaveBeenCalled();
  });
});
