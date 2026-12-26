import { afterEach, expect, it, vi } from "vitest";

import { deleteAccount } from "../src/account/delete-account";
import { installPlatform, platform, type HttpResponse } from "../src/platform";

const send = vi.fn<(url: string, request?: unknown) => Promise<HttpResponse>>();

const answer = (status: number, body: unknown): Promise<HttpResponse> =>
  Promise.resolve({
    ok: status === 200,
    status,
    json: () => Promise.resolve(body),
  });

function install() {
  installPlatform({
    ...platform(),
    http: { baseUrl: () => "https://api.example.test", send },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  send.mockReset();
});

it("T-PLAY-S1480: asks once, with the explicit confirmation, and a confirmed answer is a deletion", async () => {
  install();
  send.mockReturnValue(answer(200, { deleted: true }));

  expect(await deleteAccount()).toBe("deleted");
  expect(send.mock.calls).toEqual([
    [
      "https://api.example.test/account/delete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      },
    ],
  ]);
});

it("T-PLAY-S1481: only the exact no-session refusal means the account was no longer open here", async () => {
  install();
  send.mockReturnValueOnce(answer(401, { error: "no-session" }));
  expect(await deleteAccount()).toBe("gone");

  for (const [status, body] of [
    [401, { error: "forbidden" }],
    [401, "<html>"],
    [403, { error: "no-session" }],
    [500, { error: "internal" }],
    [503, {}],
    [200, {}],
    [200, { deleted: false }],
  ] as const) {
    send.mockReturnValueOnce(answer(status, body));
    expect(await deleteAccount(), JSON.stringify([status, body])).toBe(
      "failed",
    );
  }
});

it("T-PLAY-S1482: no answer and no API address are failures", async () => {
  install();
  send.mockRejectedValueOnce(new TypeError("offline"));
  expect(await deleteAccount()).toBe("failed");

  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  installPlatform({
    ...platform(),
    http: { baseUrl: () => undefined, send },
  });
  expect(await deleteAccount()).toBe("failed");
  expect(send).toHaveBeenCalledTimes(1);
  expect(log).toHaveBeenCalledTimes(1);
});
