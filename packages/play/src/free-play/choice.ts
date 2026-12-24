import { CROSSWORD_SIZES, type CrosswordSize } from "@miolos/core";
import type { ReactNode } from "react";

import { messages } from "../i18n";
import { FREE_PLAY_LEVELS, type FreePlayLevel } from "./catalog";

export interface Choice {
  readonly label: string;
  readonly options: readonly {
    readonly key: string;
    readonly label: string;
    readonly aria: string;
  }[];
  readonly selected: string;
  readonly onSelect: (key: string) => void;
  readonly toggle?: {
    readonly on: string;
    readonly off: string;
    readonly icon: ReactNode;
  };
}

export function choice<T extends string | number>({
  label,
  options,
  selected,
  optionLabel,
  optionAria,
  onSelect,
}: {
  readonly label: string;
  readonly options: readonly T[];
  readonly selected: T;
  readonly optionLabel: (option: T) => string;
  readonly optionAria: (option: T) => string;
  readonly onSelect: (option: T) => void;
}): Choice {
  return {
    label,
    options: options.map((option) => ({
      key: String(option),
      label: optionLabel(option),
      aria: optionAria(option),
    })),
    selected: String(selected),
    onSelect: (key) => {
      const option = options.find((candidate) => String(candidate) === key);
      if (option !== undefined) onSelect(option);
    },
  };
}

export function levelChoice(
  level: FreePlayLevel,
  onSelect: (level: FreePlayLevel) => void,
): Choice {
  const copy = messages.freePlay.level;
  return choice({
    label: copy.label,
    options: FREE_PLAY_LEVELS,
    selected: level,
    optionLabel: (option) => copy[option],
    optionAria: (option) => copy.aria(copy[option]),
    onSelect,
  });
}

export function sizeChoice(
  size: CrosswordSize,
  onSelect: (size: CrosswordSize) => void,
): Choice {
  const copy = messages.freePlay.size;
  return choice({
    label: copy.label,
    options: CROSSWORD_SIZES,
    selected: size,
    optionLabel: copy.option,
    optionAria: copy.aria,
    onSelect,
  });
}

export function variantChoice<V extends string>(
  options: readonly V[],
  names: Readonly<Record<V, string>>,
  variant: V,
  onSelect: (variant: V) => void,
): Choice {
  const copy = messages.freePlay.variant;
  return choice({
    label: copy.label,
    options,
    selected: variant,
    optionLabel: (option) => names[option],
    optionAria: (option) => copy.aria(names[option]),
    onSelect,
  });
}

export function choiceLabel({ options, selected }: Choice): string {
  return options.find((option) => option.key === selected)?.label ?? "";
}
