import { verify } from "node:crypto";
import {
  connect,
  createServer,
  type ClientHttp2Session,
  type Http2Server,
  type IncomingHttpHeaders,
  type ServerHttp2Session,
  type ServerHttp2Stream,
} from "node:http2";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";
import { inspect } from "node:util";

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { openApns } from "../src/notify/apns";
import { APNS_KEYS, decodeJwt, stubApnsKey } from "./native-push-helpers";

vi.mock("node:http2", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:http2")>();
  return { ...original, connect: vi.fn() };
});

type Request = { headers: IncomingHttpHeaders; body: string };
type Reply = (stream: ServerHttp2Stream) => void;

const PAYLOAD = { title: "Miolos", body: "Jogue hoje." };
const TOKEN = "0af9".repeat(16);

let server: Http2Server;
let port: number;
let reply: Reply;
const requests: Request[] = [];
const serverSessions: ServerHttp2Session[] = [];
const clientSessions: ClientHttp2Session[] = [];

function answer(status: number, body?: unknown): Reply {
  return (stream) => {
    stream.respond({ ":status": status });
    stream.end(typeof body === "string" ? body : JSON.stringify(body));
  };
}

beforeAll(async () => {
  server = createServer();
  server.on("session", (session) => serverSessions.push(session));
  server.on("stream", (stream: ServerHttp2Stream, headers) => {
    stream.on("error", () => {});
    void text(stream).then(
      (body) => {
        requests.push({ headers, body });
        reply(stream);
      },
      () => {},
    );
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  port = (server.address() as AddressInfo).port;
});

beforeEach(async () => {
  stubApnsKey();
  reply = answer(200, "");
  requests.length = 0;
  serverSessions.length = 0;
  clientSessions.length = 0;
  const original =
    await vi.importActual<typeof import("node:http2")>("node:http2");
  vi.mocked(connect)
    .mockReset()
    .mockImplementation(() => {
      const session = original.connect(`http://localhost:${port}`);
      clientSessions.push(session);
      return session;
    });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const session of [...clientSessions, ...serverSessions]) {
    session.destroy();
  }
});

afterAll(() => {
  server.close();
});

async function open() {
  const apns = await openApns();
  if (!apns) {
    throw new Error("APNs did not open");
  }
  return apns;
}

function silenceErrors() {
  return vi.spyOn(console, "error").mockImplementation(() => {});
}

describe("the APNs transport (#480, ADR-0170)", () => {
  it("T-API-S509: opens nothing without a key; with one, every send of a tick shares one lazy session and one ES256 token, and close ends it", async () => {
    vi.stubEnv("APNS_KEY_ID", undefined);
    expect(await openApns()).toBeUndefined();
    stubApnsKey();

    const apns = await open();
    expect(connect).not.toHaveBeenCalled();
    const before = Math.floor(Date.now() / 1000);
    expect(await apns.send(TOKEN, PAYLOAD)).toBe("sent");
    expect(await apns.send("0a", PAYLOAD)).toBe("sent");
    const after = Math.floor(Date.now() / 1000);

    expect(vi.mocked(connect).mock.calls).toEqual([
      ["https://api.push.apple.com"],
    ]);
    expect(serverSessions).toHaveLength(1);
    expect(requests.map(({ headers }) => headers[":path"])).toEqual([
      `/3/device/${TOKEN}`,
      "/3/device/0a",
    ]);

    const { headers, body } = requests[0] as Request;
    expect(headers).toMatchObject({
      ":method": "POST",
      "apns-topic": "app.miolos",
      "apns-push-type": "alert",
      "apns-priority": "10",
    });
    const expiration = Number(headers["apns-expiration"]);
    expect(expiration).toBeGreaterThanOrEqual(before + 3600);
    expect(expiration).toBeLessThanOrEqual(after + 3600);
    expect(JSON.parse(body)).toEqual({
      aps: { alert: PAYLOAD, sound: "default" },
    });

    const [scheme, jwt = ""] = (headers.authorization ?? "").split(" ");
    expect(scheme).toBe("bearer");
    expect(requests[1]?.headers.authorization).toBe(headers.authorization);
    const { header, claims, signed, signature } = decodeJwt(jwt);
    expect(header).toEqual({ alg: "ES256", kid: "KEYID12345" });
    const { iss, iat } = claims as { iss: string; iat: number };
    expect(iss).toBe("TEAMID1234");
    expect(iat).toBeGreaterThanOrEqual(before - 1);
    expect(iat).toBeLessThanOrEqual(after);
    expect(
      verify(
        "sha256",
        signed,
        { key: APNS_KEYS.publicKey, dsaEncoding: "ieee-p1363" },
        signature,
      ),
    ).toBe(true);

    apns.close();
    expect(clientSessions[0]?.destroyed).toBe(true);
  });

  it("T-API-S510: only a 410 that names a dead token is gone; every other answer, and a 410 we cannot read, is failed and logged without the token", async () => {
    const errors = silenceErrors();
    const apns = await open();
    for (const reason of ["Unregistered", "ExpiredToken"]) {
      reply = answer(410, { reason, timestamp: 1 });
      expect(await apns.send(TOKEN, PAYLOAD), reason).toBe("gone");
    }
    expect(errors).not.toHaveBeenCalled();

    const kept: [number, unknown][] = [
      [400, { reason: "BadDeviceToken" }],
      [400, { reason: "Unregistered" }],
      [400, { reason: "DeviceTokenNotForTopic" }],
      [403, { reason: "InvalidProviderToken" }],
      [404, { reason: "BadPath" }],
      [410, { reason: "SomethingNew" }],
      [410, {}],
      [410, "not json"],
      [410, ""],
      [429, { reason: "TooManyRequests" }],
      [500, { reason: "InternalServerError" }],
      [503, "unavailable"],
    ];
    for (const [status, body] of kept) {
      errors.mockClear();
      reply = answer(status, body);
      const label = `${status} ${JSON.stringify(body)}`;
      expect(await apns.send(TOKEN, PAYLOAD), label).toBe("failed");
      const logged = inspect(errors.mock.calls);
      expect(logged, label).toContain(String(status));
      expect(logged, label).not.toContain(TOKEN);
    }
    expect(connect).toHaveBeenCalledTimes(1);
    apns.close();
  });

  it("T-API-S511: a send that hangs 3 s, a dropped connection and a refused one are failed, once, and the next send opens a new session", async () => {
    const errors = silenceErrors();
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockImplementation(() => AbortSignal.any([]));
    const apns = await open();

    const hang = new AbortController();
    timeout.mockReturnValueOnce(hang.signal);
    reply = () => hang.abort();
    expect(await apns.send(TOKEN, PAYLOAD)).toBe("failed");
    expect(timeout).toHaveBeenLastCalledWith(3000);

    reply = (stream) => stream.session?.destroy();
    expect(await apns.send(TOKEN, PAYLOAD)).toBe("failed");
    expect(requests).toHaveLength(2);
    expect(connect).toHaveBeenCalledTimes(2);

    const listening = port;
    port = 1;
    expect(await apns.send(TOKEN, PAYLOAD)).toBe("failed");
    port = listening;

    expect(errors).toHaveBeenCalledTimes(3);
    expect(inspect(errors.mock.calls, { depth: 9 })).not.toContain(TOKEN);
    reply = answer(200, "");
    expect(await apns.send(TOKEN, PAYLOAD)).toBe("sent");
    expect(connect).toHaveBeenCalledTimes(4);
    apns.close();
  });

  it("T-API-S511: Apple closing the session along with an answer does not fail the send that follows at once", async () => {
    const apns = await open();
    reply = (stream) => {
      stream.session?.goaway(0);
      answer(200, "")(stream);
    };
    for (let n = 1; n <= 3; n += 1) {
      expect(await apns.send(TOKEN, PAYLOAD)).toBe("sent");
      expect(connect).toHaveBeenCalledTimes(n);
    }
    apns.close();
  });

  it.each([
    ["politely", 0],
    ["with an error", 2],
  ])(
    "T-API-S511: after a refusal, Apple closing the session %s between sends does not fail the next one",
    async (_how, code) => {
      silenceErrors();
      const apns = await open();
      reply = answer(400, { reason: "BadDeviceToken" });
      expect(await apns.send(TOKEN, PAYLOAD)).toBe("failed");

      serverSessions[0]?.goaway(code);
      const [first] = clientSessions;
      await vi.waitFor(() =>
        expect(first?.closed || first?.destroyed).toBe(true),
      );
      reply = answer(200, "");
      expect(await apns.send(TOKEN, PAYLOAD)).toBe("sent");
      expect(connect).toHaveBeenCalledTimes(2);
      apns.close();
    },
  );
});
