import {
  MEDAL_DEFINITIONS,
  ORIGINAL_GAMES,
  type Game,
  type MedalId,
  type MedalRule,
} from "@miolos/core";

export type MedalTone = "app" | "paper" | "ink" | Game;

export type MedalMark =
  | { readonly kind: "numeral"; readonly text: string }
  | { readonly kind: "games"; readonly colors: readonly MedalTone[] }
  | { readonly kind: "star" };

export interface MedalArt {
  readonly ribbon: MedalTone;
  readonly stripes: readonly MedalTone[];
  readonly mark: MedalMark;
}

export interface EarnedMedal {
  readonly id: MedalId;
  readonly art: MedalArt;
  readonly tilt: number;
}

export const MEDAL_STAR =
  "32,45.5 34.7,52.3 42,52.8 36.4,57.4 38.2,64.5 32,60.6 25.8,64.5 27.6,57.4 22,52.8 29.3,52.3";

const TILTS = [-2.5, 1.5, -1, 2, -1.5, 1] as const;

export function earnedMedals(ids: readonly string[]): readonly EarnedMedal[] {
  const earned = new Set(ids);
  return MEDAL_DEFINITIONS.flatMap(({ id, rule }, index) =>
    earned.has(id)
      ? [{ id, art: artOf(rule), tilt: TILTS[index % TILTS.length] ?? 0 }]
      : [],
  );
}

export function medalStripes(colors: readonly MedalTone[], side: -1 | 1) {
  const width = colors.length > 2 ? 2 : 2.4;
  return colors.map((tone, index) => {
    const t = (index + 1) / (colors.length + 1);
    return {
      tone,
      width,
      x1: 32 - side * (22 - 16 * t),
      x2: 32 - side * (6 - 14 * t),
    };
  });
}

export function medalGameSquare(index: number) {
  return { x: 24 + (index % 2) * 9, y: 47.5 + Math.floor(index / 2) * 9 };
}

function numeral(value: number | string): MedalMark {
  return { kind: "numeral", text: String(value) };
}

export function artOf(rule: MedalRule): MedalArt {
  switch (rule.kind) {
    case "totalWins":
      return {
        ribbon: rule.game ?? "app",
        stripes: [],
        mark: numeral(rule.count),
      };
    case "streakReached":
      return { ribbon: "app", stripes: ["paper"], mark: numeral(rule.days) };
    case "perfectDaysReached":
      return {
        ribbon: "app",
        stripes: ["paper", "paper"],
        mark: numeral(rule.count),
      };
    case "fullDaysReached":
      return {
        ribbon: "app",
        stripes: ["ink", "paper"],
        mark: numeral(rule.count),
      };
    case "termoGuessWins":
      return {
        ribbon: "termo",
        stripes: ["paper"],
        mark: numeral(`${String(rule.guesses)}ª`),
      };
    case "eachGameWon":
      return {
        ribbon: "app",
        stripes: ORIGINAL_GAMES,
        mark: { kind: "games", colors: ORIGINAL_GAMES },
      };
    case "curated":
      return { ribbon: "app", stripes: ["ink"], mark: { kind: "star" } };
  }
}
