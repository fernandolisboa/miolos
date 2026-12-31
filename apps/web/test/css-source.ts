import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export function stylesheet(relativePath: string): string {
  return stripComments(
    readFileSync(path.join(here, "..", relativePath), "utf8"),
  );
}

function opening(css: string, prelude: string): RegExpExecArray {
  const opener = new RegExp(`^[ \\t]*${escape(prelude)}[ \\t]*\\{`, "m");
  const match = opener.exec(css);
  if (match === null) {
    throw new Error(`no block for \`${prelude}\``);
  }
  return match;
}

export function ruleIndex(css: string, prelude: string): number {
  return opening(css, prelude).index;
}

export function bodyOf(css: string, prelude: string): string {
  const match = opening(css, prelude);
  const open = match.index + match[0].length - 1;
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") {
      depth += 1;
    } else if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) {
        return css.slice(open + 1, index);
      }
    }
  }
  throw new Error(`unterminated block for \`${prelude}\``);
}

export function decl(body: string, property: string): string | undefined {
  const match = new RegExp(
    `(?:^|;)\\s*${escape(property)}\\s*:\\s*([^;}]+)`,
    "m",
  ).exec(body);
  const value = match?.[1];
  return value === undefined ? undefined : value.trim();
}

export function pixels(value: string | undefined): number {
  const sum = /^calc\(([\d.]+(?:px|rem)) \+ ([\d.]+(?:px|rem))\)$/.exec(
    value?.trim() ?? "",
  );
  if (sum !== null) {
    return pixels(sum[1]) + pixels(sum[2]);
  }
  const match = /^(?:var\(--[\w-]+,\s*)?(-?[\d.]+)(px|rem)\)?$/.exec(
    value?.trim() ?? "",
  );
  if (match === null) {
    throw new Error(`\`${String(value)}\` is not a px or rem length`);
  }
  return Number(match[1]) * (match[2] === "rem" ? 16 : 1);
}

export function boardFloor(): number {
  const well = bodyOf(stylesheet("src/play/screen.module.css"), ".boardWell");
  const floor = /var\(--board-min,\s*(\d+)px\)/.exec(
    decl(well, "min-height") ?? "",
  );
  if (floor === null) {
    throw new Error("`.boardWell` declares no `--board-min` default");
  }
  return Number(floor[1]);
}

export function token(name: string): number {
  const tokens = readFileSync(
    path.join(here, "..", "..", "..", "packages", "ui", "tokens.css"),
    "utf8",
  );
  const match = new RegExp(`${escape(name)}\\s*:\\s*([^;]+)`).exec(tokens);
  return pixels(match?.[1]);
}

export function colorTokens(
  theme: "light" | "dark",
): ReadonlyMap<string, string> {
  const css = stylesheet("../../packages/ui/tokens.css");
  const body =
    theme === "light"
      ? bodyOf(css, ":root")
      : bodyOf(css, ':root[data-theme="dark"]');
  const map = new Map<string, string>();
  for (const match of body.matchAll(
    /(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;/g,
  )) {
    const name = match[1];
    const hex = match[2];
    if (name !== undefined && hex !== undefined) {
      map.set(name, hex.toUpperCase());
    }
  }
  if (map.size === 0) {
    throw new Error(`no colour tokens resolved for the ${theme} block`);
  }
  return map;
}

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function escape(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
