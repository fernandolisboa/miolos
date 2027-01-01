import { messages, routes } from "@miolos/play/i18n";
import { dark, light } from "@miolos/ui/tokens";
import { fireEvent, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";
import { ScrollView, View } from "react-native";

import { copy } from "../src/copy";
import { aDay, NOON_TODAY, TODAY } from "./a-day";
import {
  bearerOf,
  held,
  noAnswer,
  reply,
  TOKENS,
  type Route,
  type Sent,
} from "./api";
import { finishedGame, recorded } from "./finished-game";
import { answers, flat, inks, open, wait } from "./open-screen";

jest.setTimeout(60_000);

const KEY = "miolos.session.api.example.test";
const SENT = "miolos:sign-in";
const OLD = "d".repeat(43);
const ADOPTED = "e".repeat(43);
const EMAIL = "jogadora@example.com";
const CONFIRM = "/attach/confirm-code";

const words = messages.settings.account;
const { attach, confirm } = messages;
const { signIn, signOut } = copy;
const SYNC = messages.settings.games.sync.label;

const has = (email: string | null, reminderConsent = false) =>
  answers({ email, reminderConsent });
const refuses = (status: number, error: string) => () =>
  reply(status, { error });
const byAccount =
  (old: Route, next: Route): Route =>
  (sent: Sent) =>
    bearerOf(sent) === ADOPTED ? next(sent) : old(sent);

const byToken =
  (old: Route, next: Route): Route =>
  (sent) =>
    bearerOf(sent) === OLD ? old(sent) : next(sent);

const sentCode = (minutesAgo = 1) =>
  JSON.stringify({
    email: EMAIL,
    recoveryConsent: true,
    reminderConsent: false,
    sentAt: NOON_TODAY.getTime() - minutesAgo * 60_000,
  });

const openAjustes = (
  api: Record<string, Route> = {},
  stored: Record<string, string> = {},
  theme: "light" | "dark" = "light",
) =>
  open({
    page: () =>
      jest.requireActual<typeof import("../src/settings/settings-screen")>(
        "../src/settings/settings-screen",
      ).SettingsScreen,
    theme,
    routes: {
      "/day": answers(aDay(TODAY)),
      "/streak": answers({ date: TODAY, streak: 0, todayCounts: false }),
      "/account/telemetry/state": answers({ sending: true }),
      "/account/google": answers({ google: "unlinked" }),
      "/account/state": has(null),
      "/attach/request-code": answers({ sent: true }),
      ...api,
    },
    before: () => {
      standInPage();
      void SecureStore.setItemAsync(KEY, OLD);
      for (const [key, value] of Object.entries(stored)) {
        Storage.setItemSync(key, value);
      }
    },
  });

const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) => {
  await fireEvent.press(button(name));
  await wait();
};
const toggle = (name: string) => screen.getByRole("switch", { name });
const flip = async (name: string) => {
  await fireEvent.press(toggle(name));
  await wait();
};
const type = async (label: string, text: string) => {
  await fireEvent.changeText(screen.getByLabelText(label), text);
};
const code = () => screen.getByLabelText(signIn.codeLabel);
const shown = (text: string) =>
  expect(screen.getByText(text)).toBeOnTheScreen();
const gone = (text: string) => expect(screen.queryByText(text)).toBeNull();

const CARD_AT = 230;
const scrollTo = jest.fn();
// Read after the launch, which brings a fresh React Native.
const standInPage = () => {
  const methodsOf = (component: unknown) =>
    (component as { prototype: Record<string, unknown> }).prototype;
  Object.assign(methodsOf(ScrollView), {
    scrollTo,
    getInnerViewRef: () => ({}),
  });
  Object.assign(methodsOf(View), {
    measureLayout: (_page: unknown, told: (...at: number[]) => void) => {
      told(20, CARD_AT, 350, 400);
    },
  });
};
const scrollsOnce = async (act: () => Promise<void>) => {
  scrollTo.mockClear();
  await act();
  expect(scrollTo.mock.calls).toEqual([[{ y: CARD_AT - 12, animated: false }]]);
};

beforeEach(() => {
  jest.useFakeTimers({ now: NOON_TODAY });
  jest.clearAllMocks();
  Storage.clearSync();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("the e-mail card with no e-mail", () => {
  it("T-MOB-S1833 offers the form before the account answers, and when it does not", async () => {
    const state = held();
    await openAjustes({ "/account/state": state.route });
    shown(signIn.lead);
    shown(signIn.goesAlong);

    state.resolve(reply(500, {}));
    await wait();
    shown(signIn.lead);
    gone(words.unavailable);
    await fireEvent.press(
      screen.getByRole("link", { name: attach.privacyLinkLabel }),
    );
    expect(router.push).toHaveBeenCalledWith(routes.privacy);
  });

  it("T-MOB-S1834 asks for a code only with the consent, and goes on to the code", async () => {
    const { api, said } = await openAjustes();
    // .maestro/pedir-codigo.yaml finds the two fields by these.
    await fireEvent.changeText(
      screen.getByTestId("sign-in-email"),
      ` ${EMAIL} `,
    );
    expect(button(signIn.send)).toBeDisabled();
    await flip(attach.recoveryLabel);
    await flip(attach.reminderLabel);
    await press(signIn.send);

    expect(api.to("/attach/request-code").map(({ body }) => body)).toEqual([
      { email: EMAIL, recoveryConsent: true, reminderConsent: true },
    ]);
    shown(signIn.sent(EMAIL));
    expect(said()).toContain(signIn.sent(EMAIL));
    expect(screen.getByTestId("sign-in-code")).toBe(code());
    expect(code().props.autoFocus).toBe(true);
    gone(signIn.lead);
  });

  it.each([
    ["nada", answers({ sent: true }), attach.errors.invalidEmail],
    [EMAIL, refuses(429, "too-many-requests"), attach.errors.rateLimited],
    [EMAIL, refuses(502, "email-send-failed"), signIn.notSent],
    [EMAIL, noAnswer, signIn.notSent],
  ])(
    "T-MOB-S1835 %s: says what went wrong, and keeps the address",
    async (email, route, text) => {
      const { said } = await openAjustes({ "/attach/request-code": route });
      await type(attach.emailLabel, email);
      await flip(attach.recoveryLabel);
      await press(signIn.send);

      shown(text);
      expect(said()).toContain(text);
      expect(screen.getByLabelText(attach.emailLabel).props.value).toBe(email);
      expect(button(signIn.send)).toBeEnabled();
    },
  );
});

it("T-MOB-S1867 the form says it once when the account has an e-mail by now, and shows it", async () => {
  const { api, said } = await openAjustes({
    "/attach/request-code": refuses(409, "email-already-attached"),
  });
  await type(attach.emailLabel, EMAIL);
  await flip(attach.recoveryLabel);
  api.routes["/account/state"] = has("outra@example.com");
  await press(signIn.send);
  shown(attach.errors.alreadyAttached);
  shown("outra@example.com");
  expect(
    said().filter((text) => text === attach.errors.alreadyAttached),
  ).toHaveLength(1);
});

describe("the code step", () => {
  it("T-MOB-S1836 is still there when the app was closed, until the code is too old or the player leaves it", async () => {
    const { close } = await openAjustes({}, { [SENT]: sentCode(29) });
    shown(signIn.sent(EMAIL));
    await press(signIn.otherEmail);
    shown(signIn.lead);
    expect(Storage.getItemSync(SENT)).toBeNull();

    await close();
    await openAjustes({}, { [SENT]: sentCode(31) });
    shown(signIn.lead);
  });

  it("T-MOB-S1837 takes a pasted code, sends nothing by itself and asks for what is missing", async () => {
    const { api, said } = await openAjustes(
      { [CONFIRM]: refuses(422, "wrong-code") },
      { [SENT]: sentCode() },
    );
    expect(code().props).toMatchObject({
      keyboardType: "number-pad",
      autoComplete: "one-time-code",
    });
    await type(signIn.codeLabel, "1234 567");
    await press(signIn.enter);
    shown(signIn.missing);
    expect(said()).toContain(signIn.missing);

    await type(signIn.codeLabel, "1234 5678");
    expect(code().props.value).toBe("12345678");
    await wait(5_000);
    expect(api.to(CONFIRM)).toHaveLength(0);
    await press(signIn.enter);
    expect(api.to(CONFIRM).map(({ body }) => body)).toEqual([
      { code: "12345678" },
    ]);
  });

  it.each([
    [422, "wrong-code", signIn.wrong],
    [410, "invalid-or-expired", signIn.expired],
    [409, "sign-in-attached", signIn.twoAccounts],
    [409, "other-browser", signIn.failed],
    [409, "confirm-conflict", signIn.failed],
    [401, "no-session", signIn.failed],
    [500, "internal", signIn.failed],
  ])(
    "T-MOB-S1838 a %i %s is told in its own words, and the step stays",
    async (status, error, text) => {
      const { said } = await openAjustes(
        { [CONFIRM]: refuses(status, error) },
        { [SENT]: sentCode() },
      );
      await type(signIn.codeLabel, "12345678");
      await press(signIn.enter);

      shown(text);
      expect(said()).toContain(text);
      expect(code().props.value).toBe("12345678");
      expect(button(signIn.enter)).toBeEnabled();
      expect(Storage.getItemSync(SENT)).not.toBeNull();
    },
  );

  it("T-MOB-S1839 an account that has an e-mail by now shows it, and says so", async () => {
    await openAjustes(
      {
        [CONFIRM]: refuses(409, "email-already-attached"),
        "/account/state": has("outra@example.com"),
      },
      { [SENT]: sentCode() },
    );
    await type(signIn.codeLabel, "12345678");
    await press(signIn.enter);

    shown(attach.errors.alreadyAttached);
    shown("outra@example.com");
    expect(screen.queryByLabelText(signIn.codeLabel)).toBeNull();
  });

  it("T-MOB-S1840 sends another code with the same consents, and says when it cannot", async () => {
    const { api } = await openAjustes(
      { "/attach/request-code": refuses(429, "too-many-requests") },
      { [SENT]: sentCode(20) },
    );
    await type(signIn.codeLabel, "1111");
    await press(signIn.again);
    shown(attach.errors.rateLimited);
    expect(code().props.value).toBe("1111");

    api.routes["/attach/request-code"] = answers({ sent: true });
    await press(signIn.again);
    gone(attach.errors.rateLimited);
    expect(code().props.value).toBe("");
    expect(api.to("/attach/request-code").at(-1)?.body).toEqual({
      email: EMAIL,
      recoveryConsent: true,
      reminderConsent: false,
    });
    expect(Storage.getItemSync(SENT)).toBe(sentCode(0));
  });
});

describe("after the code", () => {
  it.each([
    [true, [confirm.merged.title, confirm.merged.body]],
    [false, [confirm.attached.title, confirm.attached.body, signIn.siteToo]],
  ])(
    "T-MOB-S1841 merged %s: takes one press, says it in the same card and shows the account",
    async (merged, texts) => {
      const answer = held();
      const { api, said } = await openAjustes(
        {
          [CONFIRM]: answer.route,
          "/account/state": byAccount(has(null), has(EMAIL, true)),
        },
        { [SENT]: sentCode() },
      );
      await type(signIn.codeLabel, "12345678");
      await press(signIn.enter);
      expect(button(signIn.entering)).toBeDisabled();
      expect(button(signIn.again)).toBeDisabled();
      await fireEvent(code(), "submitEditing");
      expect(api.to(CONFIRM)).toHaveLength(1);

      answer.resolve(reply(200, { merged, sessionToken: ADOPTED }));
      await wait();
      texts.forEach(shown);
      expect(said()).toContain(texts.join(" "));
      shown(EMAIL);
      expect(toggle(attach.reminderLabel)).toBeChecked();
      expect(screen.queryByLabelText(signIn.codeLabel)).toBeNull();
      expect(toggle(SYNC)).not.toBeChecked();
    },
  );

  it("T-MOB-S1842 says nothing of it once that account is deleted", async () => {
    await openAjustes(
      {
        [CONFIRM]: answers({ merged: true, sessionToken: ADOPTED }),
        "/account/state": byAccount(has(null), has(EMAIL)),
        "/account/delete": answers({ deleted: true }),
      },
      { [SENT]: sentCode() },
    );
    await type(signIn.codeLabel, "12345678");
    await press(signIn.enter);
    shown(confirm.merged.title);
    await press(messages.deleteAccount.start);
    await press(messages.deleteAccount.confirm);

    shown(messages.deleteAccount.done);
    gone(confirm.merged.title);
    gone(EMAIL);
    shown(signIn.lead);
  });

  it("T-MOB-S1868 an account signed in to after a deletion can be deleted too", async () => {
    await openAjustes({
      [CONFIRM]: answers({ merged: true, sessionToken: ADOPTED }),
      "/account/state": byAccount(has(null), has(EMAIL)),
      "/account/delete": answers({ deleted: true }),
    });
    await press(messages.deleteAccount.start);
    await press(messages.deleteAccount.confirm);
    shown(messages.deleteAccount.done);

    await type(attach.emailLabel, EMAIL);
    await flip(attach.recoveryLabel);
    await press(signIn.send);
    await type(signIn.codeLabel, "12345678");
    await press(signIn.enter);
    gone(messages.deleteAccount.done);
    expect(button(messages.deleteAccount.start)).toBeEnabled();
  });

  it("T-MOB-S1843 a code step left open goes with the account it belongs to", async () => {
    await openAjustes(
      { "/account/delete": answers({ deleted: true }) },
      { [SENT]: sentCode() },
    );
    await press(messages.deleteAccount.start);
    await press(messages.deleteAccount.confirm);
    gone(signIn.sent(EMAIL));
    shown(signIn.lead);
  });
});

it("T-MOB-S1865 each step starts at the top of the page, and nothing else scrolls it", async () => {
  const { api } = await openAjustes({
    [CONFIRM]: answers({ merged: true, sessionToken: ADOPTED }),
    "/account/state": byAccount(has(null), has(EMAIL)),
    "/session/native": answers({ ended: true }),
    "/account/delete": answers({ deleted: true }),
  });
  const ask = async () => {
    await type(attach.emailLabel, EMAIL);
    await flip(attach.recoveryLabel);
    await press(signIn.send);
  };
  await type(attach.emailLabel, EMAIL);
  expect(scrollTo).not.toHaveBeenCalled();
  await scrollsOnce(ask);
  await scrollsOnce(() => press(signIn.otherEmail));
  await scrollsOnce(ask);
  await type(signIn.codeLabel, "12345678");
  await scrollsOnce(() => press(signIn.enter));
  shown(confirm.merged.title);

  await press(signOut.start);
  await scrollsOnce(() => press(signOut.confirm));
  shown(signOut.done);

  api.routes["/session/native"] = api.mint;
  scrollTo.mockClear();
  await press(messages.deleteAccount.start);
  await press(messages.deleteAccount.confirm);
  shown(messages.deleteAccount.done);
  expect(scrollTo).not.toHaveBeenCalled();
});

describe("the e-mail card with an e-mail", () => {
  const signedIn = { "miolos:account": '"signed-in"' };

  it("T-MOB-S1844 waits for the account, and says when it cannot be read", async () => {
    const state = held();
    await openAjustes({ "/account/state": state.route }, signedIn);
    gone(signIn.lead);
    expect(flat(screen.getByTestId("account-room")).minHeight).toBe(350 * 2);
    state.resolve(reply(500, {}));
    await wait();
    shown(words.unavailable);
    gone(signIn.lead);
  });

  it("T-MOB-S1845 turns the reminder on and off, and removes the e-mail after asking", async () => {
    const { api, said } = await openAjustes({
      "/account/state": has(EMAIL),
      "/account/reminder-consent": answers({ reminderConsent: true }),
      "/account/detach-email": answers({ detached: true }),
    });
    shown(words.lostDevice);
    expect(Storage.getItemSync("miolos:account")).toBe('"signed-in"');
    await flip(attach.reminderLabel);
    expect(toggle(attach.reminderLabel)).toBeChecked();

    api.routes["/account/reminder-consent"] = () => reply(500, {});
    await flip(attach.reminderLabel);
    shown(words.reminderError);
    expect(said()).toContain(words.reminderError);
    expect(toggle(attach.reminderLabel)).not.toBeChecked();

    await press(words.detach.start);
    shown(words.detach.confirmTitle);
    expect(api.to("/account/detach-email")).toHaveLength(0);
    api.routes["/account/state"] = has(null);
    await scrollsOnce(() => press(words.detach.confirm));
    shown(words.detach.done);
    shown(signIn.lead);
    expect(screen.queryByRole("switch", { name: SYNC })).toBeNull();
    expect(Storage.getItemSync("miolos:account")).toBe('"settled"');
  });

  it("T-MOB-S1846 signs out after asking, and the card starts over", async () => {
    const { api, said } = await openAjustes({
      "/account/state": (sent) =>
        has(bearerOf(sent) === OLD ? EMAIL : null)(sent),
      "/session/native": (sent) =>
        sent.method === "DELETE"
          ? reply(200, { ended: true })
          : reply(200, {
              userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
              created: true,
              sessionToken: TOKENS[0],
            }),
    });
    await press(signOut.start);
    shown(signOut.confirmTitle);
    shown(signOut.confirmBody);
    await press(signOut.confirm);

    shown(signOut.done);
    expect(said()).toContain(signOut.done);
    gone(EMAIL);
    shown(signIn.lead);
    expect(api.to("/session/native").map(({ method }) => method)).toEqual([
      "DELETE",
      "POST",
    ]);
  });

  it("T-MOB-S1847 stays signed in when it cannot sign out, and shows an account that lost its e-mail", async () => {
    const { api, app, said } = await openAjustes({
      "/account/state": has(EMAIL),
      "/completions": noAnswer,
    });
    app.writePlayRecord(finishedGame);
    await press(signOut.start);
    await press(signOut.confirm);
    shown(signOut.error);
    expect(said()).toContain(signOut.error);
    expect(api.to("/session/native")).toHaveLength(0);
    shown(EMAIL);

    app.writePlayRecord({ ...finishedGame, pendingSync: false });
    api.routes["/session/native"] = refuses(409, "no-email");
    api.routes["/account/state"] = has(null);
    await press(signOut.confirm);
    gone(EMAIL);
    shown(signIn.lead);
    gone(signOut.done);
    shown(words.detach.done);
    expect(said()).toContain(words.detach.done);
    expect(screen.queryByRole("switch", { name: SYNC })).toBeNull();
    expect(app.readPlayRecord("binairo", finishedGame.date)).toBeDefined();
  });

  it("T-MOB-S1866 a sign-out that finds the session dead leaves the new account alone, and the phone still knows it left the other", async () => {
    const { app, api } = await openAjustes({
      "/account/state": byToken(has(EMAIL), has(null)),
      "/completions": byToken(refuses(401, "no-session"), recorded),
      "/session/native": (sent) =>
        sent.method === "DELETE"
          ? refuses(409, "no-email")()
          : reply(200, {
              userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
              created: true,
              sessionToken: TOKENS[0],
            }),
    });
    app.writePlayRecord(finishedGame);
    await press(signOut.start);
    await press(signOut.confirm);
    shown(signIn.lead);
    gone(words.detach.done);
    expect(api.to("/session/native").map(({ method }) => method)).toEqual([
      "POST",
    ]);
    expect(Storage.getItemSync("miolos:account")).toBe(JSON.stringify("ended"));
  });
});

it("T-MOB-S1848 the sync row is there with an account to sync with, and turns on", async () => {
  const { close } = await openAjustes({ "/account/state": has(EMAIL) });
  expect(toggle(SYNC)).not.toBeChecked();
  await flip(SYNC);
  expect(toggle(SYNC)).toBeChecked();
  await close();

  await openAjustes({ "/account/google": answers({ google: "linked" }) });
  expect(toggle(SYNC)).toBeOnTheScreen();
});

it.each([
  ["light", light],
  ["dark", dark],
] as const)(
  "T-MOB-S1849 in the %s theme every word of the card is in its inks",
  async (theme, palette) => {
    await openAjustes({}, { [SENT]: sentCode() }, theme);
    const colours = new Map(inks().map(([text, color]) => [text, color]));
    expect(colours.get(signIn.sent(EMAIL))).toBe(palette.ink);
    expect(colours.get(signIn.codeLabel)).toBe(palette.ink2);
    expect(colours.get(signIn.enter)).toBe(palette.paperDesk);
    expect(flat(code())).toMatchObject({
      color: palette.ink,
      backgroundColor: palette.paperDesk,
      minHeight: 44 * 2,
    });
    expect(code().props.maxFontSizeMultiplier).toBe(2);
  },
);
