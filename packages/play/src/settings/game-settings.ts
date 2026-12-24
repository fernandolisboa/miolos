import { messages } from "../i18n";
import {
  BINAIRO_FIRST_VALUES,
  NONOGRAM_LINE_CROSSES,
  readSettings,
  writeSettings,
  type Settings,
  type SettingsGame,
} from "./settings";

const copy = messages.settings.games;

type GameSetting = {
  [G in SettingsGame]: keyof Settings["games"][G];
}[SettingsGame];
type GeneralSetting = Exclude<keyof Settings, "games">;
type ChoiceValue = string | number;

interface Options {
  readonly options: readonly {
    readonly value: ChoiceValue;
    readonly label: string;
  }[];
  readonly stacked: boolean;
}

export type SettingRow = {
  readonly key: string;
  readonly text: { readonly label: string; readonly hint: string };
} & (
  | {
      readonly kind: "switch";
      readonly checked: boolean;
      readonly set: (next: boolean) => void;
    }
  | (Options & {
      readonly kind: "choice";
      readonly value: ChoiceValue;
      readonly set: (next: ChoiceValue) => void;
    })
);

const CHOICES = {
  firstValue: {
    options: BINAIRO_FIRST_VALUES.map((value) => ({
      value,
      label: String(value),
    })),
    stacked: false,
  },
  lineCross: {
    options: NONOGRAM_LINE_CROSSES.map((value) => ({
      value,
      label: copy.lineCross[value],
    })),
    stacked: true,
  },
} satisfies Partial<Record<GameSetting, Options>>;

function isChoice(setting: GameSetting): setting is keyof typeof CHOICES {
  return setting in CHOICES;
}

export function generalRows(
  settings: Settings,
  games: readonly SettingsGame[],
  clock: boolean,
): readonly SettingRow[] {
  const shown: readonly GeneralSetting[] = [
    ...(clock ? (["showClock"] as const) : []),
    "endAnimation",
    ...(games.some((game) => game !== "minesweeper")
      ? (["mistakeLimit"] as const)
      : []),
  ];
  return shown.map((key) => ({
    kind: "switch",
    key,
    text: copy.flags[key],
    checked: settings[key],
    set: (next) => {
      writeSettings({ ...readSettings(), [key]: next });
    },
  }));
}

export function gameRows(
  settings: Settings,
  game: SettingsGame,
): readonly SettingRow[] {
  const entries = Object.entries(settings.games[game]) as [
    GameSetting,
    boolean | ChoiceValue,
  ][];
  return entries.flatMap(([key, value]): readonly SettingRow[] => {
    const row = {
      key,
      text: copy.flags[key],
      set: (next: boolean | ChoiceValue) => {
        writeGameSetting(game, key, next);
      },
    };
    if (typeof value === "boolean") {
      return [{ ...row, kind: "switch", checked: value }];
    }
    return isChoice(key)
      ? [{ ...row, ...CHOICES[key], kind: "choice", value }]
      : [];
  });
}

function writeGameSetting(
  game: SettingsGame,
  setting: GameSetting,
  value: boolean | ChoiceValue,
): void {
  const current = readSettings();
  writeSettings({
    ...current,
    games: {
      ...current.games,
      [game]: { ...current.games[game], [setting]: value },
    },
  });
}
