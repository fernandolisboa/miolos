import { z } from "zod";

import type { AppEndpoint } from "../src/testing";
import {
  accepts,
  jsonSchemaOf,
  type JsonSchema,
} from "./released-contract-accepts";

type Contract = Readonly<Record<string, AppEndpoint>>;

const jsonSchema = z.custom<JsonSchema>(
  (value) => typeof value === "object" && value !== null,
);

export const releasedContractSchema = z.record(
  z.string(),
  z.strictObject({
    request: jsonSchema.optional(),
    requests: z.array(z.unknown()).optional(),
    response: jsonSchema.optional(),
    refused: z.array(z.unknown()).optional(),
  }),
);
export type ReleasedContract = z.infer<typeof releasedContractSchema>;

const readBy = (schema: z.ZodType | undefined) =>
  schema && jsonSchemaOf(schema, "input");

export function freeze(contract: Contract): ReleasedContract {
  const frozen = Object.entries(contract).map(([name, endpoint]) => [
    name,
    {
      ...endpoint,
      request: readBy(endpoint.request),
      response: readBy(endpoint.response),
    },
  ]);
  return releasedContractSchema.parse(
    JSON.parse(JSON.stringify(Object.fromEntries(frozen))),
  );
}

export function breaksIn(
  released: ReleasedContract,
  today: Contract,
): string[] {
  return Object.entries(released).flatMap(([name, then]) => {
    const now = today[name];
    if (!now) {
      return [`${name} is gone`];
    }
    const request = readBy(now.request);
    const response = now.response && jsonSchemaOf(now.response, "output");
    const readsRequest =
      request && then.request
        ? accepts(request, then.request)
        : request === then.request;
    const answersAsReleased =
      !then.response || (!!response && accepts(then.response, response));
    return [
      ...(readsRequest ? [] : [`${name} refuses a request the app sends`]),
      ...(answersAsReleased ? [] : [`${name} answers what the app refuses`]),
      ...(then.requests ?? [])
        .filter((body) => !now.request?.safeParse(body).success)
        .map((body) => `${name} refuses the request ${preview(body)}`),
      ...(then.refused ?? [])
        .filter((body) => now.response?.safeParse(body).success)
        .map((body) => `${name} may answer ${preview(body)}`),
    ];
  });
}

const preview = (body: unknown) => JSON.stringify(body).slice(0, 200);
