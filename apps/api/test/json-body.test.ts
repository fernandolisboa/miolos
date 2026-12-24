import { gameSettingsWriteSchema } from "@miolos/core";
import { describe, expect, it, vi } from "vitest";

import { MAX_BODY_CHARS, parseJsonBody } from "../src/http/json-body";
import { apiSources } from "./api-sources";

const parse = (body: string, schema = gameSettingsWriteSchema) =>
  parseJsonBody(
    new Request("http://localhost:3001/", { method: "POST", body }),
    schema,
  );

const valid = JSON.stringify({ settings: { showClock: true } });

describe("a request body is measured before it is parsed", () => {
  it("accepts a valid body up to the limit and refuses the same body past it (T-API-S520)", async () => {
    expect(await parse(valid.padEnd(MAX_BODY_CHARS))).toMatchObject({
      success: true,
    });

    const safeParse = vi.spyOn(gameSettingsWriteSchema, "safeParse");
    expect(await parse(valid.padEnd(MAX_BODY_CHARS + 1))).toEqual({
      success: false,
    });
    expect(safeParse).not.toHaveBeenCalled();
    safeParse.mockRestore();
  });

  it("refuses a body that is not JSON", async () => {
    expect(await parse("{")).toEqual({ success: false });
  });

  it("is the only reader of a request body in the api (T-API-S521)", async () => {
    const readers: string[] = [];
    for (const dir of ["app", "src"] as const) {
      for (const [name, source] of await apiSources(dir)) {
        if (
          /\breq(uest)?\s*\.\s*(json|text|formData|arrayBuffer|blob|bytes|body)\b/.test(
            source,
          )
        ) {
          readers.push(`${dir}/${name}`);
        }
      }
    }
    expect(readers).toEqual(["src/http/json-body.ts"]);
  });
});
