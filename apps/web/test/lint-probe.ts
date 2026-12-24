import { join } from "node:path";

import { ESLint } from "eslint";
import tseslint from "typescript-eslint";

import { REPO_ROOT } from "./module-graph";

const eslint = new ESLint({
  cwd: REPO_ROOT,
  overrideConfigFile: join(REPO_ROOT, "eslint.config.mjs"),
  overrideConfig: [
    {
      files: ["**/*.{ts,tsx}"],
      ...tseslint.configs.disableTypeChecked,
      languageOptions: {
        parserOptions: { projectService: false, project: false },
      },
    },
  ],
});

export const WALL_RULES = ["no-restricted-imports", "no-restricted-syntax"];

export async function lintProbe(relativePath: string, source: string) {
  const [result] = await eslint.lintText(source, {
    filePath: join(REPO_ROOT, relativePath),
  });
  if (result === undefined) {
    throw new Error(`ESLint returned no result for ${relativePath}`);
  }
  return result.messages;
}

export function ruleIds(
  messages: { ruleId: string | null }[],
): (string | null)[] {
  return messages.map((message) => message.ruleId);
}

export function wallHits(
  messages: { ruleId: string | null }[],
): (string | null)[] {
  return ruleIds(messages).filter(
    (ruleId) => ruleId !== null && WALL_RULES.includes(ruleId),
  );
}
