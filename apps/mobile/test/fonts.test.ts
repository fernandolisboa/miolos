import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import config from "../app.config";
import { type } from "../src/ui/type";

const DIR = join(__dirname, "../assets/fonts");
const names = readdirSync(DIR)
  .filter((file) => file.endsWith(".ttf"))
  .map((file) => file.slice(0, -".ttf".length));

function read(name: string) {
  const font = readFileSync(join(DIR, `${name}.ttf`));
  const tables = new Map<string, number>();
  for (let i = 0; i < font.readUInt16BE(4); i += 1) {
    const at = 12 + i * 16;
    tables.set(font.toString("latin1", at, at + 4), font.readUInt32BE(at + 8));
  }
  const table = tables.get("name")!;
  const strings = table + font.readUInt16BE(table + 4);
  const postScript: string[] = [];
  for (let i = 0; i < font.readUInt16BE(table + 2); i += 1) {
    const at = table + 6 + i * 12;
    if (font.readUInt16BE(at + 6) === 6) {
      const start = strings + font.readUInt16BE(at + 10);
      const text = font.subarray(start, start + font.readUInt16BE(at + 8));
      postScript.push(Buffer.from(text).swap16().toString("utf16le"));
    }
  }
  return {
    postScript,
    variable: tables.has("fvar"),
    averageWidth: font.readInt16BE(tables.get("OS/2")! + 2),
  };
}

describe("embedded fonts", () => {
  it("T-MOB-S17 every file matches its recorded digest", () => {
    const recorded = readFileSync(join(DIR, "SHA256SUMS"), "utf8");
    const actual = names
      .map((name) => {
        const bytes = readFileSync(join(DIR, `${name}.ttf`));
        const digest = createHash("sha256").update(bytes).digest("hex");
        return `${digest}  ${name}.ttf\n`;
      })
      .join("");
    expect(actual).toBe(recorded);
  });

  it("T-MOB-S18 every file is static and its PostScript name is its file name", () => {
    for (const name of names) {
      expect(read(name)).toMatchObject({ postScript: [name], variable: false });
    }
  });

  it("T-MOB-S19 each Fraunces file is the optical size its name says", () => {
    const widths = names
      .filter((name) => name.startsWith("Fraunces"))
      .map((name) => [name, read(name).averageWidth]);
    expect(Object.fromEntries(widths)).toEqual({
      "Fraunces-400-20": 1143,
      "Fraunces-400i-13": 1099,
      "Fraunces-450-20": 1152,
      "Fraunces-500-20": 1161,
      "Fraunces-550-20": 1171,
      "Fraunces-550-22": 1169,
      "Fraunces-550-26": 1165,
      "Fraunces-550-28": 1163,
      "Fraunces-550-30": 1161,
      "Fraunces-550-34": 1157,
      "Fraunces-550i-20": 1127,
      "Fraunces-600-20": 1180,
      "Fraunces-600-22": 1178,
      "Fraunces-600-26": 1175,
      "Fraunces-600-30": 1171,
      "Fraunces-600-40": 1161,
      "Fraunces-600i-14": 1144,
      "Fraunces-600i-24": 1135,
      "Fraunces-600i-28": 1132,
      "Fraunces-600i-30": 1130,
    });
  });

  it("T-MOB-S20 the text styles, the embedded list and the files agree", () => {
    const used = Object.values(type).map((style) => style.fontFamily);
    expect([...new Set(used)].sort()).toEqual(names);

    const plugin = config.plugins?.find(
      (entry) => Array.isArray(entry) && entry[0] === "expo-font",
    );
    expect(plugin?.[1]).toEqual({
      fonts: names.map((name) => `./assets/fonts/${name}.ttf`),
    });
  });
});
