import { z } from "zod";

export type JsonSchema = z.core.JSONSchema.JSONSchema;

export function jsonSchemaOf(
  schema: z.ZodType,
  io: "input" | "output",
): JsonSchema {
  const json = z.toJSONSchema(schema, { io });
  delete json.$schema;
  return json;
}

type Rule = (reader: JsonSchema, writer: JsonSchema) => boolean;

const typesOf = ({ type = [] }: JsonSchema) => [type].flat();

const branchesOf = (schema: JsonSchema): JsonSchema[] =>
  schema.anyOf ??
  schema.oneOf ??
  (Array.isArray(schema.type)
    ? schema.type.map((type) => ({ ...schema, type }))
    : []);

const valuesOf = ({ enum: values, const: value }: JsonSchema) =>
  values ?? (value === undefined ? [] : [value]);

const undeclaredOf = ({ additionalProperties = true }: JsonSchema) =>
  additionalProperties;

const atLeast =
  (keyword: "minLength" | "minItems"): Rule =>
  (reader, writer) =>
    Number(writer[keyword]) >= Number(reader[keyword]);

const atMost =
  (keyword: "maxLength" | "maxItems"): Rule =>
  (reader, writer) =>
    Number(writer[keyword]) <= Number(reader[keyword]);

const anyBranch: Rule = (reader, writer) =>
  branchesOf(reader).some((branch) => accepts(branch, writer));

const listedValues: Rule = (reader, writer) => {
  const values = valuesOf(writer);
  return values.length > 0 && values.every((v) => valuesOf(reader).includes(v));
};

const everyProperty: Rule = (reader, writer) =>
  Object.keys({ ...reader.properties, ...writer.properties }).every((name) =>
    accepts(
      reader.properties?.[name] ?? undeclaredOf(reader),
      writer.properties?.[name] ?? undeclaredOf(writer),
    ),
  ) && accepts(undeclaredOf(reader), undeclaredOf(writer));

const everyItem: Rule = (reader, writer) => {
  const { prefixItems: read = [], items: readRest = true } = reader;
  const { prefixItems: written = [], items: writtenRest = true } = writer;
  if (Array.isArray(readRest) || Array.isArray(writtenRest)) {
    return false;
  }
  const longest = read.length > written.length ? read : written;
  return (
    longest.every((_, i) =>
      accepts(read[i] ?? readRest, written[i] ?? writtenRest),
    ) && accepts(readRest, writtenRest)
  );
};

const RULES: Readonly<Record<string, Rule>> = {
  anyOf: anyBranch,
  oneOf: anyBranch,

  const: listedValues,
  enum: listedValues,

  type: (reader, writer) =>
    typesOf(writer).length > 0 &&
    typesOf(writer).every(
      (type) =>
        typesOf(reader).includes(type) ||
        (type === "integer" && typesOf(reader).includes("number")),
    ),

  minimum: ({ minimum }, writer) =>
    Number(writer.minimum) >= Number(minimum) ||
    Number(writer.exclusiveMinimum) >= Number(minimum),
  exclusiveMinimum: ({ exclusiveMinimum }, writer) =>
    Number(writer.exclusiveMinimum) >= Number(exclusiveMinimum) ||
    Number(writer.minimum) > Number(exclusiveMinimum),
  maximum: ({ maximum }, writer) => Number(writer.maximum) <= Number(maximum),

  minLength: atLeast("minLength"),
  maxLength: atMost("maxLength"),
  format: (reader, writer) => reader.format === writer.format,
  pattern: (reader, writer) => reader.pattern === writer.pattern,

  minItems: atLeast("minItems"),
  maxItems: atMost("maxItems"),
  items: everyItem,
  prefixItems: everyItem,

  properties: everyProperty,
  additionalProperties: everyProperty,
  required: ({ required = [] }, writer) =>
    required.every((name) => writer.required?.includes(name)),
  propertyNames: (reader, writer) =>
    accepts(reader.propertyNames ?? true, writer.propertyNames ?? true),
};

export function accepts(
  reader: JsonSchema | boolean,
  writer: JsonSchema | boolean,
): boolean {
  if (reader === true || writer === false) {
    return true;
  }
  if (reader === false) {
    return false;
  }
  if (writer === true) {
    return accepts(reader, {});
  }
  if (!Object.keys(writer).every((keyword) => Object.hasOwn(RULES, keyword))) {
    return false;
  }
  const branches = branchesOf(writer);
  if (branches.length > 0) {
    return branches.every((branch) => accepts(reader, branch));
  }
  return Object.keys(reader).every(
    (keyword) =>
      Object.hasOwn(RULES, keyword) &&
      RULES[keyword]?.(reader, writer) === true,
  );
}
