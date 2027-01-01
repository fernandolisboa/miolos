import type { z } from "zod";

import {
  accountDeleteResponseSchema,
  accountDeleteSchema,
  accountDetachEmailResponseSchema,
  accountDetachEmailSchema,
  accountStateResponseSchema,
  gameSettingsStateResponseSchema,
  gameSettingsWriteResponseSchema,
  gameSettingsWriteSchema,
  reminderConsentResponseSchema,
  reminderConsentSchema,
  telemetryChoiceResponseSchema,
  telemetryChoiceSchema,
} from "./contracts/account";
import { appStatusResponseSchema } from "./contracts/app";
import {
  archiveDayResponseSchema,
  archiveResponseSchema,
} from "./contracts/archive";
import {
  attachConfirmCodeSchema,
  attachConfirmSchema,
  attachDismissResponseSchema,
  attachDismissSchema,
  attachRequestResponseSchema,
  attachRequestSchema,
  attachStateResponseSchema,
  nativeAttachConfirmResponseSchema,
} from "./contracts/attach";
import {
  apiErrorResponseSchema,
  completionRequestSchema,
  completionResponseSchema,
} from "./contracts/completion";
import {
  CROSSWORD_SIZES,
  dailyBinairoResponseSchema,
  dailyCrosswordResponseSchema,
  dailyMinesweeperResponseSchema,
  dailyNonogramResponseSchema,
  dailyQueensResponseSchema,
  dailySudokuResponseSchema,
  dailyTermoResponseSchema,
  nonogramSizeSchema,
  queensSizeSchema,
} from "./contracts/daily";
import { dayResponseSchema } from "./contracts/day";
import {
  accountGoogleResponseSchema,
  accountUnlinkGoogleResponseSchema,
  accountUnlinkGoogleSchema,
} from "./contracts/google";
import { hintAllowanceResponseSchema } from "./contracts/hints";
import { medalsResponseSchema } from "./contracts/medals";
import {
  nativePushTokenSchema,
  notificationsDismissResponseSchema,
  notificationsDismissSchema,
  notificationsStateResponseSchema,
  pushSubscribeResponseSchema,
  pushUnsubscribeResponseSchema,
} from "./contracts/notifications";
import {
  onboardingSeenResponseSchema,
  onboardingSeenSchema,
  onboardingStateResponseSchema,
} from "./contracts/onboarding";
import {
  nativeSessionEndResponseSchema,
  nativeSessionEndSchema,
  nativeSessionResponseSchema,
  sessionResponseSchema,
} from "./contracts/session";
import {
  fullDaysResponseSchema,
  statsCalendarResponseSchema,
  statsResponseSchema,
} from "./contracts/stats";
import { streakResponseSchema } from "./contracts/streak";
import { telemetryRelayRequestSchema } from "./contracts/telemetry";
import {
  termoGuessRequestSchema,
  termoGuessResponseSchema,
} from "./contracts/termo-guess";
import { type Game, GAMES, recordFor } from "./game";

export interface AppEndpoint {
  readonly request?: z.ZodType;
  readonly requests?: readonly unknown[];
  readonly response?: z.ZodType;
  readonly refused?: readonly unknown[];
}

const date = "2026-01-15";
const notADate = "2026-02-30";
const token = "a".repeat(43);

const cells = <T>(side: number, value: T): T[] =>
  Array.from({ length: side ** 2 }, () => value);

const rows = <T>(side: number, value: T): T[][] =>
  Array.from({ length: side }, () => Array.from({ length: side }, () => value));

const completion = { date, elapsedMs: 60_000, hintsUsed: 0 };

const completions = [
  { ...completion, game: "binairo", grid: cells(8, 0) },
  { ...completion, game: "sudoku", grid: cells(9, 1) },
  { ...completion, game: "termo", guesses: ["carta"] },
  { ...completion, game: "minesweeper", hit: null },
  { ...completion, game: "minesweeper", hit: 0 },
  ...nonogramSizeSchema.options.map(({ value }) => ({
    ...completion,
    game: "nonogram",
    grid: cells(value, 1),
  })),
  ...queensSizeSchema.options.map(({ value }) => ({
    ...completion,
    game: "queens",
    grid: cells(value, 0),
  })),
  ...CROSSWORD_SIZES.map((side) => ({
    ...completion,
    game: "crossword",
    grid: ["a", null, ...cells(side, "a").slice(2)],
  })),
];

const dayWith = (nonogram: object) => ({
  date,
  games: { ...recordFor(GAMES, () => ({ status: "pending" })), nonogram },
});

const unfinishedClaims = [
  { elapsedMs: 60_000 },
  { hintsUsed: 0 },
  { motifName: "Gato" },
  { motifTones: "k" },
].flatMap((claim) => [
  dayWith({ status: "pending", ...claim }),
  dayWith({ status: "played", ...claim }),
]);

const clue = {
  number: 1,
  direction: "across",
  row: 0,
  col: 0,
  length: 5,
  clue: "Dica",
};

const crossword = (grid: (string | null)[][], entry = clue) => ({
  game: "crossword",
  date,
  grid,
  clues: [entry],
});

const nonogram = (clueSize: number, rowCount: number, colCount: number) => ({
  game: "nonogram",
  date,
  size: 5,
  clues: {
    size: clueSize,
    rows: Array.from({ length: rowCount }, () => [1]),
    cols: Array.from({ length: colCount }, () => [1]),
  },
});

const queens = (regions: readonly number[]) => ({
  game: "queens",
  date,
  size: 7,
  regions,
});

const sevenRegions = cells(7, 0).map((_, i) => i % 7);

const settingsGroup = (size: number) =>
  Object.fromEntries(
    Array.from({ length: size }, (_, i) => [`k${i + 10}`, "x".repeat(32)]),
  );

const settingsOfAlmost4096Chars = {
  a: settingsGroup(40),
  b: settingsGroup(40),
  c: settingsGroup(19),
};

const phones = [
  { platform: "ios", token: "0af9".repeat(16) },
  { platform: "android", token: `dQw4-_:${"A1b2".repeat(254)}` },
];

const daily = {
  binairo: { response: dailyBinairoResponseSchema },
  crossword: {
    response: dailyCrosswordResponseSchema,
    refused: [
      ...[1, 2, 3, 4, 6].map((side) =>
        crossword(rows(side, "a"), { ...clue, length: Math.min(side, 5) }),
      ),
      crossword(
        rows(5, "a").map((row) => row.slice(1)),
        { ...clue, length: 4 },
      ),
      crossword(rows(5, "a"), { ...clue, col: 1 }),
      crossword(rows(5, null)),
    ],
  },
  minesweeper: {
    response: dailyMinesweeperResponseSchema,
    refused: [
      {
        game: "minesweeper",
        date,
        rows: 16,
        columns: 10,
        mines: [0, 1, ...Array.from({ length: 158 }, () => 0)],
        start: 0,
      },
    ],
  },
  nonogram: {
    response: dailyNonogramResponseSchema,
    refused: [nonogram(5, 4, 5), nonogram(5, 5, 4), nonogram(8, 8, 8)],
  },
  queens: {
    response: dailyQueensResponseSchema,
    refused: [
      queens(sevenRegions.slice(1)),
      queens(sevenRegions.map((id) => id + 1)),
      queens(cells(7, 0)),
    ],
  },
  sudoku: { response: dailySudokuResponseSchema },
  termo: { response: dailyTermoResponseSchema },
} satisfies Record<Game, AppEndpoint>;

const attachRequest: AppEndpoint = {
  request: attachRequestSchema,
  requests: [
    {
      email: " Alguem@Exemplo.com ",
      recoveryConsent: true,
      reminderConsent: false,
    },
    {
      email: `${"a".repeat(64)}+miolos@${"exemplo.".repeat(22)}gov.br`,
      recoveryConsent: true,
      reminderConsent: true,
    },
  ],
  response: attachRequestResponseSchema,
};

export const APP_ERROR: AppEndpoint = { response: apiErrorResponseSchema };

export const APP_CONTRACT: Readonly<Record<string, AppEndpoint>> = {
  "GET /app/status": { response: appStatusResponseSchema },

  "POST /session": { response: sessionResponseSchema },
  "POST /session/native": { response: nativeSessionResponseSchema },
  "DELETE /session/native": {
    request: nativeSessionEndSchema,
    requests: [{ confirm: true }],
    response: nativeSessionEndResponseSchema,
  },

  "GET /daily/binairo": daily.binairo,
  "GET /daily/crossword": daily.crossword,
  "GET /daily/minesweeper": daily.minesweeper,
  "GET /daily/nonogram": daily.nonogram,
  "GET /daily/queens": daily.queens,
  "GET /daily/sudoku": daily.sudoku,
  "GET /daily/termo": daily.termo,
  "POST /termo/guess": {
    request: termoGuessRequestSchema,
    requests: [{ game: "termo", date, guesses: ["carta", "porta"] }],
    response: termoGuessResponseSchema,
    refused: [
      { status: "playing", answer: "carta" },
      { status: "won" },
      { status: "lost" },
    ].map((end) => ({
      game: "termo",
      date,
      tiles: [Array.from({ length: 5 }, () => "correct")],
      ...end,
    })),
  },
  "POST /completions": {
    request: completionRequestSchema,
    requests: completions,
    response: completionResponseSchema,
  },
  "GET /hints": { response: hintAllowanceResponseSchema },

  "GET /archive": {
    response: archiveResponseSchema,
    refused: [{ dates: [notADate] }],
  },
  "GET /archive/day": {
    response: archiveDayResponseSchema,
    refused: [{ date: notADate, games: recordFor(GAMES, () => true) }],
  },
  "GET /archive/binairo": daily.binairo,
  "GET /archive/crossword": daily.crossword,
  "GET /archive/minesweeper": daily.minesweeper,
  "GET /archive/nonogram": daily.nonogram,
  "GET /archive/queens": daily.queens,
  "GET /archive/sudoku": daily.sudoku,
  "GET /archive/termo": daily.termo,

  "GET /day": { response: dayResponseSchema, refused: unfinishedClaims },
  "GET /streak": { response: streakResponseSchema },
  "GET /stats": { response: statsResponseSchema },
  "GET /stats/calendar": {
    response: statsCalendarResponseSchema,
    refused: [{ days: [{ date: notADate, state: "onTime", perfect: true }] }],
  },
  "GET /stats/full-days": {
    response: fullDaysResponseSchema,
    refused: [{ dates: [notADate] }],
  },
  "GET /medals": {
    response: medalsResponseSchema,
    refused: [{ medals: ["primeira", "primeira"] }],
  },

  "GET /account/state": { response: accountStateResponseSchema },
  "POST /account/delete": {
    request: accountDeleteSchema,
    requests: [{ confirm: true }],
    response: accountDeleteResponseSchema,
  },
  "POST /account/detach-email": {
    request: accountDetachEmailSchema,
    requests: [{ confirm: true }],
    response: accountDetachEmailResponseSchema,
  },
  "POST /account/reminder-consent": {
    request: reminderConsentSchema,
    requests: [{ granted: true }],
    response: reminderConsentResponseSchema,
  },
  "GET /account/game-settings/state": {
    response: gameSettingsStateResponseSchema,
    refused: [
      { settings: settingsGroup(41) },
      { settings: { ...settingsOfAlmost4096Chars, d: settingsGroup(1) } },
    ],
  },
  "POST /account/game-settings": {
    request: gameSettingsWriteSchema,
    requests: [{ settings: settingsOfAlmost4096Chars }],
    response: gameSettingsWriteResponseSchema,
  },
  "GET /account/telemetry/state": { response: telemetryChoiceResponseSchema },
  "POST /account/telemetry": {
    request: telemetryChoiceSchema,
    requests: [{ sending: false }],
    response: telemetryChoiceResponseSchema,
  },
  "GET /account/google": { response: accountGoogleResponseSchema },
  "POST /account/unlink-google": {
    request: accountUnlinkGoogleSchema,
    requests: [{ confirm: true }],
    response: accountUnlinkGoogleResponseSchema,
  },

  "GET /attach/state": { response: attachStateResponseSchema },
  "POST /attach/request": attachRequest,
  "POST /attach/request-code": attachRequest,
  "POST /attach/confirm": {
    request: attachConfirmSchema,
    requests: [{ token }],
    response: nativeAttachConfirmResponseSchema,
  },
  "POST /attach/confirm-code": {
    request: attachConfirmCodeSchema,
    requests: [{ code: "01234567" }],
    response: nativeAttachConfirmResponseSchema,
  },
  "POST /attach/dismiss": {
    request: attachDismissSchema,
    requests: [{}],
    response: attachDismissResponseSchema,
  },

  "GET /notifications/state": { response: notificationsStateResponseSchema },
  "POST /notifications/dismiss": {
    request: notificationsDismissSchema,
    requests: [{}],
    response: notificationsDismissResponseSchema,
  },
  "POST /push/native-tokens": {
    request: nativePushTokenSchema,
    requests: phones,
    response: pushSubscribeResponseSchema,
  },
  "DELETE /push/native-tokens": {
    request: nativePushTokenSchema,
    requests: phones,
    response: pushUnsubscribeResponseSchema,
  },
  "GET /onboarding/state": { response: onboardingStateResponseSchema },
  "POST /onboarding/seen": {
    request: onboardingSeenSchema,
    requests: [{}],
    response: onboardingSeenResponseSchema,
  },
  "POST /telemetry": {
    request: telemetryRelayRequestSchema,
    requests: [
      { event: "puzzle_started", properties: { game: "termo", date } },
    ],
  },
};

export const NOT_FOR_THE_APP: readonly string[] = [
  "GET /",
  "GET /health",
  "GET /buffer-depth",
  "GET /cron/publish",
  "GET /cron/notify",
  "GET /admin/state",
  "POST /admin/config",
  "POST /admin/members",
  "DELETE /admin/members",
  "GET /auth/google/start",
  "GET /auth/google/callback",
  "POST /push/subscriptions",
  "DELETE /push/subscriptions",
];
