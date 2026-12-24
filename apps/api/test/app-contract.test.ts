import { APP_CONTRACT, NOT_FOR_THE_APP } from "@miolos/core/testing";
import { describe, expect, it } from "vitest";

import { apiSources } from "./api-sources";

const HANDLER =
  /^export (?:async )?(?:function|const) (GET|HEAD|POST|PUT|PATCH|DELETE)\b/gm;

const routes = [...(await apiSources("app"))].filter(([file]) =>
  /(^|\/)route\.ts$/.test(file),
);

const handlers = routes.flatMap(([file, source]) =>
  [...source.matchAll(HANDLER)].map(
    ([, method]) => `${method} /${file.replace(/\/?route\.ts$/, "")}`,
  ),
);

describe("the app's contract covers the API", () => {
  it("T-API-S564: every handler is in APP_CONTRACT or NOT_FOR_THE_APP, once, and both name only real handlers", () => {
    expect(
      [...Object.keys(APP_CONTRACT), ...NOT_FOR_THE_APP].sort(),
      "List the endpoint in packages/core/src/app-contract.ts: in APP_CONTRACT if the app may call it, else in NOT_FOR_THE_APP. An endpoint a released app calls is never removed or renamed, see ADR-0168.",
    ).toEqual(handlers.sort());
  });

  it("T-API-S565: every route file yields a handler the walk can read", () => {
    const silent = routes.filter(([, source]) => !source.match(HANDLER));
    expect(silent.map(([file]) => file)).toEqual([]);
    for (const [file, source] of routes) {
      expect(source, file).not.toMatch(/^export (\{|\*|let|var)/m);
    }
  });
});
