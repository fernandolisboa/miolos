import type { TermoVariant } from "@miolos/games/termo";
import { messages } from "@miolos/play/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, type ViewStyle } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { PartidaTermo } from "../src/dev/partida-termo";
import { typeKeys } from "./key-touch";
import { hidden, press } from "./sudoku-helpers";

export type Node = ReturnType<typeof screen.getByTestId>;

const { variant: copy } = messages.freePlay;

export const flat = (style: unknown) =>
  (StyleSheet.flatten(style as ViewStyle) ?? {}) as Record<string, unknown>;
export const byId = (id: string) => screen.getByTestId(id, hidden);
export const styleById = (id: string) => flat(byId(id).props.style);
export const wait = (ms: number) =>
  act(() => jest.advanceTimersByTimeAsync(ms));
export const name = (id: string) =>
  byId(id).props.accessibilityLabel as string | undefined;

export const type = (letters: string) => typeKeys([...letters]);
export const enter = () => typeKeys(["enter"]);
export const erase = (times = 1) =>
  typeKeys(Array.from({ length: times }, () => "erase"));
export async function guess(...words: readonly string[]) {
  for (const word of words) {
    await type(word);
    await enter();
  }
}

const WELLS = {
  classico: { width: 358, height: 500 },
  dueto: { width: 358, height: 500 },
  quarteto: { width: 358, height: 572 },
};

export const layout = (variant: TermoVariant = "classico") =>
  fireEvent(byId("board-well"), "layout", {
    nativeEvent: { layout: WELLS[variant] },
  });

export async function deal(variant: TermoVariant = "classico") {
  await wait(50);
  await layout(variant);
}

export async function choose(variant: TermoVariant) {
  await press(/Trocar a variante$/);
  await press(copy.aria(copy[variant]));
}

export const start = (game: ReactElement) =>
  render(game, { wrapper: GestureHandlerRootView });

export async function open(variant: TermoVariant = "classico") {
  await start(<PartidaTermo />);
  if (variant !== "classico") {
    await choose(variant);
  }
  await deal(variant);
}
