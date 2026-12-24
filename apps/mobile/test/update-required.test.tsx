import { APP_HEADER, isOlderAppVersion, parseAppHeader } from "@miolos/core";
import type { PlayRecord } from "@miolos/play/play/play-record";
import { flushPendingCompletions } from "@miolos/play/play/sync";
import { router } from "expo-router";
import { act, renderRouter, screen } from "expo-router/testing-library";
import { BackHandler, Text } from "react-native";

import config from "../app.config";
import Layout from "../src/app/_layout";
import Home from "../src/app/index";
import { changeAppState, controlAppState } from "./app-state";

jest.unmock("expo-router");
jest.mock("../src/dev/flags", () => ({ flags: { devScreens: true } }));
jest.setTimeout(60_000);

const Stub = () => <Text>outra tela</Text>;
const routes = {
  _layout: Layout,
  index: Home,
  galeria: Stub,
  motor: Stub,
  atualizar: Stub,
};

const API_URL = "https://api.example.test";

const record: PlayRecord = {
  v: 1,
  game: "binairo",
  date: "2026-12-24",
  entries: Array.from({ length: 64 }, () => null),
  grid: Array.from({ length: 64 }, (_, index) => (index % 2 === 0 ? 0 : 1)),
  elapsedMs: 1_000,
  hintsUsed: 0,
  concluded: true,
  pendingSync: true,
  syncOutcome: "pending",
};

type Route = () => Promise<Response>;

function reply(status: number, body: unknown): Promise<Response> {
  return Promise.resolve({
    ok: status === 200,
    status,
    json: () => Promise.resolve(body),
  } as Response);
}

function held() {
  let resolve: (response: Promise<Response>) => void = () => {};
  const promise = new Promise<Response>((done) => {
    resolve = done;
  });
  return { route: () => promise, resolve };
}

const offline: Route = () => Promise.reject(new TypeError("offline"));

let minimum: string;
let statusRoute: Route | undefined;
let completions: Route;
let statusRequests: number;

function judge(header: string | undefined): Promise<Response> {
  const client = parseAppHeader(header ?? null);
  return client === undefined
    ? reply(400, {})
    : reply(200, {
        updateRequired: isOlderAppVersion(client.version, minimum),
      });
}

beforeEach(() => {
  minimum = "0.0.0";
  statusRoute = undefined;
  completions = () => reply(404, {});
  statusRequests = 0;
  process.env.EXPO_PUBLIC_API_URL = API_URL;
  controlAppState();
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(global, "fetch").mockImplementation((input, init) => {
    const url = input as string;
    if (url === `${API_URL}/app/status`) {
      statusRequests += 1;
      const headers = init?.headers as Record<string, string>;
      return statusRoute?.() ?? judge(headers[APP_HEADER]);
    }
    return url === `${API_URL}/completions` ? completions() : reply(200, {});
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function wait(ms = 0) {
  await act(() => jest.advanceTimersByTimeAsync(ms));
}

async function open() {
  await renderRouter(routes);
  await wait();
}

async function comeBack() {
  await act(() => {
    changeAppState("background");
    changeAppState("active");
  });
  await wait();
}

const blocked = () =>
  screen.queryByRole("header", { name: "Saiu Miolos novo" }) !== null;

describe("the update screen follows the server", () => {
  it("T-MOB-S168 shows when the minimum passes the app, and goes when it drops", async () => {
    await open();
    expect(blocked()).toBe(false);

    minimum = config.version ?? "";
    await comeBack();
    expect(blocked()).toBe(false);

    minimum = "9.0.0";
    await comeBack();
    expect(blocked()).toBe(true);

    minimum = "0.0.0";
    await comeBack();
    expect(blocked()).toBe(false);
    expect(screen.getByRole("button", { name: "Motor" })).toBeOnTheScreen();
  });

  it.each<[string, Route | "no URL"]>([
    ["no API URL", "no URL"],
    ["a network error", offline],
    ["a 400", () => reply(400, { updateRequired: true })],
    ["a 500", () => reply(500, { updateRequired: false })],
    [
      "bad JSON",
      () =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError("bad")),
        } as Response),
    ],
    ["a wrong shape", () => reply(200, { updateRequired: "yes" })],
  ])("T-MOB-S169 changes nothing on %s", async (_name, failure) => {
    const fail = () => {
      if (failure === "no URL") {
        delete process.env.EXPO_PUBLIC_API_URL;
      } else {
        statusRoute = failure;
      }
    };
    const mend = () => {
      process.env.EXPO_PUBLIC_API_URL = API_URL;
      statusRoute = undefined;
    };
    await open();

    fail();
    await comeBack();
    expect(blocked()).toBe(false);

    mend();
    minimum = "9.0.0";
    await comeBack();
    expect(blocked()).toBe(true);

    fail();
    await comeBack();
    expect(blocked()).toBe(true);
  });

  it("T-MOB-S170 asks at start and on each return only", async () => {
    await open();
    expect(statusRequests).toBe(1);

    await act(() => {
      changeAppState("inactive");
      changeAppState("background");
    });
    await wait();
    expect(statusRequests).toBe(1);

    await act(() => {
      changeAppState("active");
    });
    await wait();
    expect(statusRequests).toBe(2);
  });

  it("T-MOB-S171 lets a newer answer win over a late one", async () => {
    await open();
    const late = held();
    statusRoute = late.route;
    await comeBack();
    statusRoute = undefined;
    await comeBack();

    late.resolve(reply(200, { updateRequired: true }));
    await wait();

    expect(blocked()).toBe(false);
  });

  it("T-MOB-S171a keeps an older answer when the newer request fails", async () => {
    await open();
    const late = held();
    statusRoute = late.route;
    await comeBack();
    statusRoute = offline;
    await comeBack();

    late.resolve(reply(200, { updateRequired: true }));
    await wait();

    expect(blocked()).toBe(true);
  });
});

describe("finished games go first", () => {
  async function queueRecord() {
    completions = () => reply(500, {});
    await act(() => flushPendingCompletions(record));
  }

  it.each(["waiting in the queue", "already being sent"])(
    "T-MOB-S172 holds the screen for a game %s",
    async (state) => {
      await open();
      const post = held();
      if (state === "waiting in the queue") {
        await queueRecord();
        completions = post.route;
      } else {
        completions = post.route;
        void flushPendingCompletions(record);
        await wait();
      }

      minimum = "9.0.0";
      await comeBack();
      expect(blocked()).toBe(false);

      post.resolve(reply(404, {}));
      await wait();
      expect(blocked()).toBe(true);
    },
  );

  it("T-MOB-S172d holds it for a second game finished while the first is sent", async () => {
    await open();
    const first = held();
    completions = first.route;
    void flushPendingCompletions(record);
    await wait();
    void flushPendingCompletions({ ...record, date: "2026-12-23" });

    minimum = "9.0.0";
    await comeBack();
    const second = held();
    completions = second.route;
    first.resolve(reply(404, {}));
    await wait();
    expect(blocked()).toBe(false);

    second.resolve(reply(404, {}));
    await wait();
    expect(blocked()).toBe(true);
  });

  it("T-MOB-S172a waits five seconds at most, however often the app returns", async () => {
    await open();
    await queueRecord();
    const post = held();
    completions = post.route;

    minimum = "9.0.0";
    await comeBack();
    await wait(3_000);
    await comeBack();
    await wait(1_999);
    expect(blocked()).toBe(false);
    await wait(1);
    expect(blocked()).toBe(true);

    post.resolve(reply(404, {}));
    await wait();
  });

  it("T-MOB-S172b does not wait on a sync that fails", async () => {
    await open();
    await queueRecord();
    completions = offline;

    minimum = "9.0.0";
    await comeBack();
    expect(blocked()).toBe(true);

    completions = () => reply(404, {});
    await act(() => flushPendingCompletions());
  });

  it("T-MOB-S172c never shows when the minimum drops during the wait", async () => {
    await open();
    await queueRecord();
    const post = held();
    completions = post.route;

    minimum = "9.0.0";
    await comeBack();
    minimum = "0.0.0";
    await comeBack();
    post.resolve(reply(404, {}));
    await wait(5_000);

    expect(blocked()).toBe(false);
  });
});

describe("there is no way past the screen", () => {
  it.each([
    ["failing", offline],
    ["hanging", () => new Promise<Response>(() => {})],
  ])(
    "T-MOB-S173 holds against back and against a route, with the next request %s",
    async (_name, next) => {
      type Handler = Parameters<typeof BackHandler.addEventListener>[1];
      const handlers = new Set<Handler>();
      jest
        .spyOn(BackHandler, "addEventListener")
        .mockImplementation((_type, handler) => {
          handlers.add(handler);
          return { remove: () => void handlers.delete(handler) };
        });
      await open();
      await act(() => {
        router.push("/motor");
      });
      minimum = "9.0.0";
      await comeBack();
      expect(blocked()).toBe(true);

      expect(handlers.size).toBeGreaterThan(0);
      expect(
        [...handlers].map((handler) =>
          Boolean(handler({ type: "hardwareBackPress", timeStamp: 0 })),
        ),
      ).not.toContain(true);

      statusRoute = next;
      await act(() => {
        router.push("/motor");
      });
      await wait();
      expect(blocked()).toBe(true);
      expect(screen.queryByText("outra tela")).toBeNull();
    },
  );
});
