import { readdir, readFile } from "node:fs/promises";

export async function apiSources(
  dir: "app" | "src",
): Promise<Map<string, string>> {
  const root = new URL(`../${dir}/`, import.meta.url);
  const names = (await readdir(root, { recursive: true }))
    .filter((name) => name.endsWith(".ts"))
    .sort();
  const sources = new Map<string, string>();
  for (const name of names) {
    sources.set(name, await readFile(new URL(name, root), "utf8"));
  }
  return sources;
}
