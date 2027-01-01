import { routes } from "@miolos/play/i18n";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, screen } from "@testing-library/react-native";
import { router, useIsFocused } from "expo-router";
import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";

import { copy } from "../src/copy";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import { bearerOf, held, never, reply, type Route } from "./api";
import { finishedGame } from "./finished-game";
import { answers, flat, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const { invite, ended } = copy.fromSite;
const ACCOUNT = "miolos:account";
const SENT = "miolos:sign-in";

const sentCode = JSON.stringify({
  email: "jogadora@example.com",
  recoveryConsent: true,
  reminderConsent: false,
  sentAt: NOON_TODAY.getTime(),
});
const streakOf = (streak: number) =>
  answers({ date: TODAY, streak, todayCounts: streak > 0 });

const openHoje = (
  api: Record<string, Route> = {},
  before?: Parameters<typeof open>[0]["before"],
  theme: "light" | "dark" = "light",
) =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/hub/hoje")>("../src/hub/hoje")
        .Hoje,
    routes: { "/day": answers(aDay(TODAY)), "/streak": streakOf(0), ...api },
    theme,
    before,
  });

const strip = (text: string) => screen.queryByRole("link", { name: text });
const visitAgain = async (redraw: () => Promise<void>) => {
  for (const inFront of [false, true]) {
    jest.mocked(useIsFocused).mockReturnValue(inFront);
    await redraw();
  }
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
  jest.mocked(useIsFocused).mockReturnValue(true);
  Storage.clearSync();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the strip for who already plays on the site", () => {
  it("T-MOB-S1850 is there before any answer, above the cards, and leads to Ajustes", async () => {
    await openHoje({ "/day": never, "/streak": never });
    const order = screen.container
      .queryAll(
        ({ props }) =>
          props.accessibilityLabel === invite || props.testID === "card-row",
      )
      .map(({ props }) => props.accessibilityLabel as string | undefined);
    expect(order[0]).toBe(invite);
    expect(order.length).toBeGreaterThan(1);

    await fireEvent.press(strip(invite)!);
    expect(router.push).toHaveBeenCalledWith(routes.settings);
  });

  it.each([
    [
      "a game finished on this phone",
      (app: { writePlayRecord: (game: typeof finishedGame) => void }) => {
        app.writePlayRecord(finishedGame);
      },
    ],
    [
      "an account with an e-mail",
      () => {
        Storage.setItemSync(ACCOUNT, '"signed-in"');
      },
    ],
  ])("T-MOB-S1851 is not there with %s", async (_why, before) => {
    await openHoje({}, before);
    expect(strip(invite)).toBeNull();
  });

  it("T-MOB-S1852 stays for the whole visit when a streak arrives, and is gone on the next", async () => {
    const streak = held();
    const { redraw } = await openHoje({ "/streak": streak.route });
    streak.resolve(reply(200, { date: TODAY, streak: 4, todayCounts: false }));
    await wait();
    expect(strip(invite)).toBeOnTheScreen();

    await visitAgain(redraw);
    expect(strip(invite)).toBeNull();
  });

  it("T-MOB-S1853 is there while a code waits, whatever was played", async () => {
    const { redraw } = await openHoje({}, (app) => {
      app.writePlayRecord(finishedGame);
      Storage.setItemSync(ACCOUNT, '"settled"');
      Storage.setItemSync(SENT, sentCode);
    });
    expect(strip(invite)).toBeOnTheScreen();

    jest
      .requireActual<typeof import("../src/account/sign-in")>(
        "../src/account/sign-in",
      )
      .forgetSentCode();
    await visitAgain(redraw);
    expect(strip(invite)).toBeNull();
  });

  it("T-MOB-S1864 is there after a confirm with no answer, even when the code is too old", async () => {
    await openHoje({}, (app) => {
      app.writePlayRecord(finishedGame);
      Storage.setItemSync(ACCOUNT, '"entering"');
    });
    expect(strip(invite)).toBeOnTheScreen();
  });

  it("T-MOB-S1854 says the phone left the account when its session died elsewhere", async () => {
    await openHoje(
      {
        "/streak": (sent) =>
          bearerOf(sent) === "d".repeat(43)
            ? reply(401, { error: "no-session" })
            : reply(200, { date: TODAY, streak: 0, todayCounts: false }),
      },
      () => {
        void SecureStore.setItemAsync(
          "miolos.session.api.example.test",
          "d".repeat(43),
        );
        Storage.setItemSync(ACCOUNT, '"signed-in"');
      },
    );
    await wait();
    expect(strip(ended)).toBeOnTheScreen();
    expect(strip(invite)).toBeNull();
  });

  it.each([
    ["light", light],
    ["dark", dark],
  ] as const)(
    "T-MOB-S1855 is paper in the %s theme, and tall enough to touch",
    async (theme, palette) => {
      await openHoje({}, undefined, theme);
      const face = screen.getByText(invite).parent!;
      expect(flat(face)).toMatchObject({
        backgroundColor: palette.paperCard,
        borderColor: palette.line,
        minHeight: 44,
      });
      expect(flat(screen.getByText(invite)).color).toBe(palette.ink);
    },
  );
});
