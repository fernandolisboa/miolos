import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import shards from "../.maestro/shards.json";

const DIR = join(__dirname, "../.maestro");
const read = (flow: string) => readFileSync(join(DIR, `${flow}.yaml`), "utf8");
const flows = readdirSync(DIR)
  .filter((file) => file.endsWith(".yaml"))
  .map((file) => file.slice(0, -".yaml".length));

const subFlows = (flow: string) =>
  [...read(flow).matchAll(/(?:file|- runFlow): *([\w-]+)\.yaml/g)].map(
    ([, name]) => name!,
  );

const shots = (flow: string): number =>
  subFlows(flow).reduce(
    (sum, sub) => sum + shots(sub),
    read(flow).match(/^\s*- takeScreenshot:/gm)?.length ?? 0,
  );

const total = (names: readonly string[]) =>
  names.reduce((sum, name) => sum + shots(name), 0);

it("T-MOB-S1141 puts every flow in one list or makes it a sub-flow, and runs every shard", () => {
  const listed = [...shards.jogos, ...shards.android, ...shards.aparencia];
  const called = new Set(flows.flatMap(subFlows));

  expect([...listed].sort()).toEqual(
    flows.filter((f) => !called.has(f)).sort(),
  );

  const workflow = readFileSync(
    join(__dirname, "../../../.github/workflows/mobile.yml"),
    "utf8",
  );
  const matrices = [...workflow.matchAll(/shard: \[(.*)\]/g)].map(([, list]) =>
    list!.replaceAll('"', "").split(", ").sort(),
  );
  expect(matrices).toEqual([
    Object.keys(shards.screens.android).sort(),
    Object.keys(shards.screens.ios).sort(),
  ]);
});

it("T-MOB-S1142 counts each shard's screenshots, and they add up to the full run", () => {
  const games = total(shards.jogos);
  // An appearance shard runs its flows in both themes.
  const looks = 2 * total(shards.aparencia);

  expect(shards.screens).toEqual({
    android: {
      jogos: games + total(shards.android),
      "390": looks,
      "360": looks,
    },
    ios: { jogos: games, aparencia: looks },
  });
  const sum = (counts: Record<string, number>) =>
    Object.values(counts).reduce((a, b) => a + b, 0);
  expect(sum(shards.screens.android)).toBe(183);
  expect(sum(shards.screens.ios)).toBe(102);
});
