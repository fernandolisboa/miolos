/// <reference types="node" />
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { APP_CONTRACT, APP_ERROR } from "../src/testing";
import {
  breaksIn,
  freeze,
  releasedContractSchema,
} from "./released-contract-check";

const RELEASED = join(import.meta.dirname, "released");
const UNRELEASED = "unreleased.json";

const today = { ...APP_CONTRACT, "every error": APP_ERROR };

const read = (file: string) =>
  releasedContractSchema.parse(
    JSON.parse(readFileSync(join(RELEASED, file), "utf8")),
  );

if (process.env["WRITE_RELEASED_CONTRACT"] === "1") {
  writeFileSync(
    join(RELEASED, UNRELEASED),
    await format(JSON.stringify(freeze(today)), { parser: "json" }),
  );
}

const isOpen = (object: object) =>
  !("additionalProperties" in object && object.additionalProperties === false);

const hasClosedKeys = (object: object) =>
  "propertyNames" in object &&
  typeof object.propertyNames === "object" &&
  object.propertyNames !== null &&
  "enum" in object.propertyNames;

function declaredObjects(node: unknown): object[] {
  if (typeof node !== "object" || node === null) {
    return [];
  }
  const nested = Object.values(node).flatMap(declaredObjects);
  const declared =
    "type" in node &&
    node.type === "object" &&
    ("properties" in node || hasClosedKeys(node));
  return declared ? [node, ...nested] : nested;
}

describe("the released contract", () => {
  it("T-CORE-S387: unreleased.json is what today's code generates", () => {
    expect(
      read(UNRELEASED),
      "The app's contract changed. If the change is meant, regenerate with `WRITE_RELEASED_CONTRACT=1 pnpm --filter @miolos/core exec vitest run test/released-contract.test.ts` and commit unreleased.json; never edit another file in released/.",
    ).toEqual(freeze(today));
  });

  it.each(readdirSync(RELEASED))(
    "T-CORE-S388: an app holding %s keeps working",
    (file) => {
      expect(
        breaksIn(read(file), today),
        file === UNRELEASED
          ? "If T-CORE-S387 fails too, regenerate as it says. If this fails alone, a refine changed what JSON Schema cannot show: correct the sample in packages/core/src/app-contract.ts, then regenerate."
          : `This change breaks the apps installed with ${file}. Do not edit that file: change the contract by adding only, see ADR-0168.`,
      ).toEqual([]);
    },
  );

  it("T-CORE-S389: every request has a sample, and only a refine refuses a refused body", () => {
    for (const [name, endpoint] of Object.entries(today)) {
      const { request, requests = [], response, refused = [] } = endpoint;
      expect(requests.length > 0, name).toBe(request !== undefined);
      for (const body of refused) {
        const codes = response
          ?.safeParse(body)
          .error?.issues.map(({ code }) => code);
        expect(new Set(codes), `${name} ${JSON.stringify(body)}`).toEqual(
          new Set(["custom"]),
        );
      }
    }
  });

  it("T-CORE-S389a: every response object is open and every request object is closed, at every depth", () => {
    for (const [name, { request, response }] of Object.entries(freeze(today))) {
      expect(
        declaredObjects(response).filter((o) => !isOpen(o) || hasClosedKeys(o)),
        `${name}: an app refuses a response that grows; use z.object`,
      ).toEqual([]);
      expect(
        declaredObjects(request).filter((o) => isOpen(o) && !hasClosedKeys(o)),
        `${name}: a request ignores a field it does not know; use z.strictObject`,
      ).toEqual([]);
    }
  });
});

describe("breaksIn", () => {
  it("T-CORE-S389b: a response record keyed by a closed list counts as closed", () => {
    const { "GET /x": frozen } = freeze({
      "GET /x": { response: z.partialRecord(z.enum(["termo"]), z.number()) },
    });
    expect(
      declaredObjects(frozen?.response).filter(hasClosedKeys),
    ).toHaveLength(1);
  });

  const settings = z
    .object({ side: z.number() })
    .refine(({ side }) => side !== 6);
  const released = {
    "POST /x": {
      request: z.strictObject({ email: z.string() }),
      requests: [{ email: "a" }],
      response: settings,
      refused: [{ side: 6 }],
    },
  };
  const endpoint = released["POST /x"];

  it.each([
    ["nothing changed", endpoint, []],
    ["the endpoint is gone", undefined, ["POST /x is gone"]],
    [
      "the request gained a required field",
      {
        ...endpoint,
        request: endpoint.request.extend({ consent: z.boolean() }),
      },
      [
        "POST /x refuses a request the app sends",
        'POST /x refuses the request {"email":"a"}',
      ],
    ],
    [
      "the request gained an optional field",
      {
        ...endpoint,
        request: endpoint.request.extend({ consent: z.boolean().optional() }),
      },
      [],
    ],
    [
      "a refine tightened the request",
      { ...endpoint, request: endpoint.request.refine(() => false) },
      ['POST /x refuses the request {"email":"a"}'],
    ],
    [
      "the response lost a field",
      { ...endpoint, response: z.object({}).refine(() => false) },
      ["POST /x answers what the app refuses"],
    ],
    [
      "the response gained a field",
      {
        ...endpoint,
        response: settings.safeExtend({ extra: z.string() }),
      },
      [],
    ],
    [
      "a refine loosened the response",
      { ...endpoint, response: z.object({ side: z.number() }) },
      ['POST /x may answer {"side":6}'],
    ],
    [
      "the response is gone",
      { ...endpoint, response: undefined },
      ["POST /x answers what the app refuses"],
    ],
  ])("T-CORE-S388a: %s", (_change, now, breaks) => {
    expect(
      breaksIn(freeze(released), now === undefined ? {} : { "POST /x": now }),
    ).toEqual(breaks);
  });

  it("T-CORE-S388b: a request body where the app sends none is a break", () => {
    expect(
      breaksIn(freeze({ "POST /x": {} }), { "POST /x": endpoint }),
    ).toEqual(["POST /x refuses a request the app sends"]);
  });
});
