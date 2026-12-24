import { describe, expect, it } from "vitest";
import { z } from "zod";

import { gameSchema, nonogramSizeSchema, termoTilesSchema } from "../src/index";
import { accepts, jsonSchemaOf } from "./released-contract-accepts";

const reader = (schema: z.ZodType) => jsonSchemaOf(schema, "input");
const response = (schema: z.ZodType) => jsonSchemaOf(schema, "output");

const statCount = z.number().int().min(0);

const base = z.object({ date: z.string(), count: statCount });

const RESPONSES: readonly {
  readonly change: string;
  readonly released: z.ZodType;
  readonly today: z.ZodType;
  readonly fine: boolean;
}[] = [
  { change: "nothing", released: base, today: base, fine: true },
  {
    change: "a new field",
    released: base,
    today: base.extend({ extra: z.boolean() }),
    fine: true,
  },
  {
    change: "an eighth game",
    released: z.object({ games: z.object({ termo: base }) }),
    today: z.object({ games: z.object({ termo: base, eighth: base }) }),
    fine: true,
  },
  {
    change: "a new field for a reader that refuses unknown keys",
    released: z.strictObject({ date: z.string() }),
    today: base,
    fine: false,
  },
  {
    change: "a removed field",
    released: base,
    today: base.omit({ count: true }),
    fine: false,
  },
  {
    change: "a removed field the app holds optional",
    released: base.partial({ count: true }),
    today: base.omit({ count: true }),
    fine: true,
  },
  {
    change: "a required field turned optional",
    released: base,
    today: base.partial({ count: true }),
    fine: false,
  },
  {
    change: "an optional field turned required",
    released: base.partial({ count: true }),
    today: base,
    fine: true,
  },
  {
    change: "an optional field with another type",
    released: base.partial({ count: true }),
    today: base.extend({ count: z.string() }).partial({ count: true }),
    fine: false,
  },
  {
    change: "a new enum value",
    released: z.enum(["won", "lost"]),
    today: z.enum(["won", "lost", "drawn"]),
    fine: false,
  },
  {
    change: "a removed enum value",
    released: z.enum(["won", "lost"]),
    today: z.enum(["won"]),
    fine: true,
  },
  {
    change: "an enum turned any string",
    released: z.enum(["won", "lost"]),
    today: z.string(),
    fine: false,
  },
  {
    change: "an enum read as any string",
    released: z.string(),
    today: gameSchema,
    fine: true,
  },
  {
    change: "a new literal",
    released: nonogramSizeSchema,
    today: z.union([...nonogramSizeSchema.options, z.literal(20)]),
    fine: false,
  },
  {
    change: "another literal",
    released: z.literal(8),
    today: z.literal(9),
    fine: false,
  },
  {
    change: "a field that became nullable",
    released: statCount,
    today: statCount.nullable(),
    fine: false,
  },
  {
    change: "a field no longer null",
    released: statCount.nullable(),
    today: statCount,
    fine: true,
  },
  {
    change: "a new union member",
    released: z.discriminatedUnion("game", [
      z.object({ game: z.literal("termo") }),
    ]),
    today: z.discriminatedUnion("game", [
      z.object({ game: z.literal("termo") }),
      z.object({ game: z.literal("sudoku") }),
    ]),
    fine: false,
  },
  {
    change: "another type",
    released: z.string(),
    today: z.boolean(),
    fine: false,
  },
  {
    change: "an integer read as a number",
    released: z.number(),
    today: z.number().int(),
    fine: true,
  },
  {
    change: "a number read as an integer",
    released: z.number().int(),
    today: z.number(),
    fine: false,
  },
  {
    change: "a longer tuple",
    released: z.tuple([statCount, statCount]),
    today: z.tuple([statCount, statCount, statCount]),
    fine: false,
  },
  {
    change: "a shorter tuple",
    released: z.tuple([statCount, statCount]),
    today: z.tuple([statCount]),
    fine: false,
  },
  {
    change: "a tuple with a tail",
    released: z.tuple([statCount]),
    today: z.tuple([statCount], statCount),
    fine: false,
  },
  {
    change: "the same tuples",
    released: z.array(termoTilesSchema),
    today: z.array(termoTilesSchema),
    fine: true,
  },
  {
    change: "array items of another type",
    released: z.array(z.string()),
    today: z.array(z.number()),
    fine: false,
  },
  {
    change: "a record with another value",
    released: z.record(z.string(), z.boolean()),
    today: z.record(z.string(), z.string()),
    fine: false,
  },
  {
    change: "an object where the app reads a record",
    released: z.record(z.string(), z.boolean()),
    today: z.object({ sending: z.string() }),
    fine: false,
  },
  {
    change: "a record with looser keys",
    released: z.record(z.string().regex(/^[a-z]+$/), z.boolean()),
    today: z.record(z.string(), z.boolean()),
    fine: false,
  },
  {
    change: "the same record",
    released: z.record(z.string().regex(/^[a-z]+$/), z.boolean()),
    today: z.record(z.string().regex(/^[a-z]+$/), z.boolean()),
    fine: true,
  },
  {
    change: "a string without its pattern",
    released: z.string().regex(/^[a-z]$/),
    today: z.string(),
    fine: false,
  },
  {
    change: "another pattern",
    released: z.string().regex(/^[a-z]$/),
    today: z.string().regex(/^[a-z]{2}$/),
    fine: false,
  },
  {
    change: "another format",
    released: z.uuid(),
    today: z.email(),
    fine: false,
  },
  {
    change: "a keyword not handled",
    released: z.number(),
    today: z.number().multipleOf(5),
    fine: false,
  },
  {
    change: "a constraint not handled",
    released: z.number().multipleOf(5),
    today: z.number().multipleOf(5),
    fine: false,
  },
];

const REQUESTS: readonly {
  readonly change: string;
  readonly released: z.ZodType;
  readonly today: z.ZodType;
  readonly fine: boolean;
}[] = [
  {
    change: "a new optional field",
    released: z.strictObject({ sending: z.boolean() }),
    today: z.strictObject({
      sending: z.boolean(),
      note: z.string().optional(),
    }),
    fine: true,
  },
  {
    change: "a new required field",
    released: z.strictObject({ sending: z.boolean() }),
    today: z.strictObject({ sending: z.boolean(), note: z.string() }),
    fine: false,
  },
  {
    change: "a field the API no longer takes",
    released: z.strictObject({ sending: z.boolean(), note: z.string() }),
    today: z.strictObject({ sending: z.boolean() }),
    fine: false,
  },
  {
    change: "a new optional field an open writer may already send",
    released: z.object({ sending: z.boolean() }),
    today: z.object({ sending: z.boolean(), note: z.string().optional() }),
    fine: false,
  },
  {
    change: "a removed enum value",
    released: z.enum(["won", "lost"]),
    today: z.enum(["won"]),
    fine: false,
  },
  {
    change: "a new enum value",
    released: z.enum(["won", "lost"]),
    today: z.enum(["won", "lost", "drawn"]),
    fine: true,
  },
];

const BOUNDS: readonly {
  readonly bound: string;
  readonly loose: z.ZodType;
  readonly tight: z.ZodType;
}[] = [
  { bound: "minimum", loose: z.number().min(1), tight: z.number().min(2) },
  { bound: "maximum", loose: z.number().max(9), tight: z.number().max(8) },
  { bound: "no minimum", loose: z.number(), tight: z.number().min(0) },
  {
    bound: "exclusive minimum",
    loose: z.number().min(0),
    tight: z.number().positive(),
  },
  {
    bound: "an integer below an exclusive bound",
    loose: z.number().positive(),
    tight: z.number().min(1),
  },
  { bound: "minLength", loose: z.string(), tight: z.string().min(1) },
  { bound: "maxLength", loose: z.string().max(9), tight: z.string().max(8) },
  {
    bound: "minItems",
    loose: z.array(z.string()),
    tight: z.array(z.string()).min(1),
  },
  {
    bound: "maxItems",
    loose: z.array(z.string()).max(49),
    tight: z.array(z.string()).max(36),
  },
];

describe("accepts", () => {
  it.each(RESPONSES)(
    "T-CORE-S385: today's API answers with $change: fine is $fine",
    ({ released, today, fine }) => {
      expect(accepts(reader(released), response(today))).toBe(fine);
    },
  );

  it.each(REQUESTS)(
    "T-CORE-S385a: today's API reads $change: fine is $fine",
    ({ released, today, fine }) => {
      expect(accepts(reader(today), reader(released))).toBe(fine);
    },
  );

  it.each(BOUNDS)(
    "T-CORE-S386: a reader takes a tighter writer and refuses a looser one: $bound",
    ({ loose, tight }) => {
      expect(accepts(reader(loose), response(tight))).toBe(true);
      expect(accepts(reader(tight), response(loose))).toBe(false);
    },
  );

  it.each([
    ["uuid", z.uuid(), z.guid()],
    ["date-time", z.iso.datetime(), z.iso.datetime({ offset: true })],
    ["email", z.email(), z.email({ pattern: /@/ })],
  ])(
    "T-CORE-S386a: a shared format hides no looser pattern: %s",
    (_format, released, today) => {
      expect(accepts(reader(released), response(released))).toBe(true);
      expect(accepts(reader(released), response(today))).toBe(false);
    },
  );

  it("T-CORE-S386b: no reader takes a keyword outside the table", () => {
    expect(accepts({ type: "string", $ref: "#" }, { type: "string" })).toBe(
      false,
    );
    expect(accepts({ type: "string" }, { type: "string", $ref: "#" })).toBe(
      false,
    );
  });
});
