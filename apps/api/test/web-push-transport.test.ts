import { createECDH, randomBytes } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { buffer } from "node:stream/consumers";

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
import { generateVAPIDKeys } from "web-push";

import { sendWebPush } from "../src/notify/transport";

const VAPID = generateVAPIDKeys();
const PAYLOAD = { title: "Miolos", body: "Jogue hoje." };

const browser = createECDH("prime256v1");
const KEYS = {
  p256dh: browser.generateKeys("base64url"),
  auth: randomBytes(16).toString("base64url"),
};

let server: Server;
let endpoint: string;
let reply: (response: ServerResponse) => void;
const requests: { message: IncomingMessage; body: Buffer }[] = [];

beforeAll(async () => {
  server = createServer((message, response) => {
    void buffer(message).then((body) => {
      requests.push({ message, body });
      reply(response);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  endpoint = `http://localhost:${port}/send/segredo`;
});

beforeEach(() => {
  requests.length = 0;
  vi.stubEnv("VAPID_PUBLIC_KEY", VAPID.publicKey);
  vi.stubEnv("VAPID_PRIVATE_KEY", VAPID.privateKey);
  vi.stubEnv("VAPID_SUBJECT", "mailto:miolos@filx.app");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

function send(to = endpoint) {
  return sendWebPush({ endpoint: to, ...KEYS }, PAYLOAD);
}

describe("sendWebPush (#480, ADR-0170)", () => {
  it("T-API-S515: posts the encrypted reminder with a one-hour life, and 404 and 410 are gone while anything else is failed, logged without the endpoint", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});

    reply = (response) => response.writeHead(201).end();
    expect(await send()).toBe("sent");
    const [first] = requests;
    expect(first?.message.method).toBe("POST");
    expect(first?.message.headers).toMatchObject({
      ttl: "3600",
      "content-encoding": "aes128gcm",
      "content-type": "application/octet-stream",
      "content-length": String(first?.body.length),
      authorization: expect.stringMatching(/^vapid t=.+, k=/) as string,
    });
    expect(first?.body.toString("latin1")).not.toContain(PAYLOAD.body);

    for (const status of [404, 410]) {
      reply = (response) => response.writeHead(status).end();
      expect(await send()).toBe("gone");
    }
    expect(errors).not.toHaveBeenCalled();

    for (const status of [301, 400, 429, 500]) {
      reply = (response) =>
        response.writeHead(status, { location: endpoint }).end();
      expect(await send()).toBe("failed");
    }
    expect(requests).toHaveLength(7);
    expect(await send("http://localhost:1/segredo")).toBe("failed");
    expect(await send("http://a:segredo@localhost/")).toBe("failed");
    expect(errors.mock.calls.map((call) => call[1] as unknown)).toEqual([
      301,
      400,
      429,
      500,
      "TypeError",
      "TypeError",
    ]);
  });

  it("T-API-S515a: a send has 3 s in all, however slowly the endpoint answers, and never waits for the body", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const deadline = new AbortController();
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValueOnce(deadline.signal);

    reply = (response) => {
      response.socket?.write("HTTP/1.1 201 Created\r\nX-Slow: ");
      deadline.abort(new DOMException("timed out", "TimeoutError"));
    };
    expect(await send()).toBe("failed");
    expect(timeout).toHaveBeenCalledWith(3000);
    expect(errors.mock.calls).toEqual([["web push: not sent", "TimeoutError"]]);

    const released = new Promise((resolve) => {
      reply = (response) => {
        response.on("close", () => resolve("released"));
        response.writeHead(201).write("never ends");
      };
    });
    expect(await send()).toBe("sent");
    expect(await released).toBe("released");
  });
});
