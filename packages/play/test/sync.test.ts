import { expect, it, vi } from "vitest";

import { installPlatform, platform, type HttpResponse } from "../src/platform";
import { flushPendingCompletions, onRecordSettled } from "../src/play/sync";
import { solvedBinairoRecord } from "./binairo-day";

function response(status: number): HttpResponse {
  return { ok: status === 200, status, json: () => Promise.resolve({}) };
}

it("T-PLAY-S268: a flush asked for while one runs stays pending until that one ends", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  let answer: ((value: HttpResponse) => void) | undefined;
  installPlatform({
    ...platform(),
    http: {
      baseUrl: () => "https://api.example.test",
      send: (url) =>
        url.endsWith("/completions")
          ? new Promise((resolve) => {
              answer = resolve;
            })
          : Promise.resolve(response(200)),
    },
  });
  let joined = false;

  const first = flushPendingCompletions(solvedBinairoRecord());
  const second = flushPendingCompletions().then(() => {
    joined = true;
  });
  await vi.waitFor(() => {
    expect(answer).toBeDefined();
  });

  expect(joined).toBe(false);
  answer?.(response(404));
  await Promise.all([first, second]);
  expect(joined).toBe(true);
});

it("T-PLAY-S1326: tells listeners about each settled record, recorded or refused, and not about a retry", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const record = solvedBinairoRecord();
  const answers = [
    response(500),
    response(422),
    {
      ...response(200),
      json: () =>
        Promise.resolve({
          game: record.game,
          date: record.date,
          outcome: "won",
          onTime: true,
          recorded: true,
          elapsedMs: record.elapsedMs,
          hintsUsed: record.hintsUsed,
        }),
    },
  ];
  installPlatform({
    ...platform(),
    http: {
      baseUrl: () => "https://api.example.test",
      send: (url) =>
        Promise.resolve(
          url.endsWith("/completions") ? answers.shift()! : response(200),
        ),
    },
  });
  const settled = vi.fn();
  onRecordSettled(settled);

  await flushPendingCompletions(record);
  expect(settled).toHaveBeenCalledTimes(0);
  await flushPendingCompletions(record);
  expect(settled).toHaveBeenCalledTimes(1);
  await flushPendingCompletions(record);
  expect(settled).toHaveBeenCalledTimes(2);
});
