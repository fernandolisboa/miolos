import { messages } from "@miolos/play/i18n";
import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet, type ViewStyle } from "react-native";

const { digitAria } = messages.games.sudoku.play.keypad;

export const hidden = { includeHiddenElements: true };

export const cell = (at: number) => screen.getByTestId(`cell-${at}`);
export const label = (at: number) =>
  cell(at).props.accessibilityLabel as string;
export const tap = (at: number) => fireEvent.press(cell(at));

export const styleOf = (testID: string) =>
  StyleSheet.flatten(
    screen.getByTestId(testID, hidden).props.style as ViewStyle,
  ) as Record<string, unknown>;

export const press = (name: string | RegExp) =>
  fireEvent.press(screen.getByLabelText(name));
export const digitKey = (digit: number) => new RegExp(`^${digitAria(digit)}`);
export const wrongDigit = (right: number) => (right % 9) + 1;
