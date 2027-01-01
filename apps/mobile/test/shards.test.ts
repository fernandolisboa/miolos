import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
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
  const listed = [
    ...shards.jogos,
    ...shards.android,
    ...shards.textoGrande,
    ...shards.aparencia,
  ];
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
  const games = total(shards.jogos) + total(shards.textoGrande);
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
  expect(sum(shards.screens.android)).toBe(313);
  expect(sum(shards.screens.ios)).toBe(185);
});

// One swipe on a busy simulator took 24 seconds, and Maestro's own limit is 20.
it("T-MOB-S1439 gives every scroll in a flow the time a slow device needs", () => {
  const short = flows.flatMap((flow) =>
    [...read(flow).matchAll(/^( *)- scrollUntilVisible:\n(?:\1 {4}.*\n)+/gm)]
      .filter(([step]) => !step.includes("timeout: 90000"))
      .map(([step]) => `${flow}: ${step}`),
  );
  expect(short).toEqual([]);
});

const withSubFlows = (flow: string): string[] => [
  flow,
  ...subFlows(flow).flatMap(withSubFlows),
];

// A just booted simulator once answered after 17 seconds, longer than a plain assert waits.
it("T-MOB-S1439b gives every check in a shard's first flow a time of its own", () => {
  const first = [shards.jogos[0]!, shards.aparencia[0]!].flatMap(withSubFlows);
  expect(first).toContain("tema");
  const text = first.map(read).join("\n");
  expect(text).not.toMatch(/- assert(Not)?Visible:/);
  const times = [...text.matchAll(/timeout: (\d+)/g)].map(([, ms]) => +ms!);
  expect(Math.min(...times)).toBeGreaterThanOrEqual(30000);
});

it.each([
  [
    "ios",
    "warm-up: the result of this run does not count\nrun warm-up motor\nnext\n",
  ],
  ["android", "next\n"],
])(
  "T-MOB-S1439c runs one flow that does not count on a just booted simulator (%s)",
  (platform, expected) => {
    const script = readFileSync(
      join(__dirname, "../scripts/maestro.sh"),
      "utf8",
    );
    const [warmUp] = /^warm_up\(\) \{$[\s\S]*?^\}$/m.exec(script)!;
    const out = mkdtempSync(join(tmpdir(), "shard-"));
    try {
      const said = execFileSync(
        "bash",
        [
          "-c",
          `set -euo pipefail\nplatform=${platform} out="$1"\nrun() { echo "run $*"; mkdir "$out/$1"; return 1; }\n${warmUp}\nwarm_up\necho next`,
          "bash",
          out,
        ],
        { encoding: "utf8" },
      );
      expect(said).toBe(expected);
      expect(readdirSync(out)).toEqual([]);
    } finally {
      rmSync(out, { recursive: true });
    }
    expect(script).toMatch(/^start_api\nwarm_up\n/m);
    expect(shards.jogos).toContain(/run warm-up (\S+)/.exec(warmUp)![1]);
  },
);

const DRIVER =
  "error: -[maestro_driver_iosUITests.maestro_driver_iosUITests testHttpServer] : ";

it.each([
  [`${DRIVER}Failed to get screenshot: Timed out`, true],
  [
    `${DRIVER}Failed to resolve query: Timed out while evaluating UI query.`,
    true,
  ],
  [
    "\tmaestro-driver-iosUITests-Runner (6612) encountered an error (Early unexpected exit, operation never finished bootstrapping)",
    true,
  ],
  [`${DRIVER}Failed to resolve query: No matches found`, false],
  ['Assertion is false: "Como jogar" is visible', false],
])("T-MOB-S1439a tells a dead driver from a failed check: %s", (line, dead) => {
  const [fault] = /^device_fault\(\) \{$[\s\S]*?^\}$/m.exec(
    readFileSync(join(__dirname, "../scripts/maestro.sh"), "utf8"),
  )!;
  const out = mkdtempSync(join(tmpdir(), "shard-"));
  try {
    writeFileSync(join(out, "xctest_runner.log"), `${line}\n`);
    const said = execFileSync(
      "bash",
      ["-c", `out="$1"\n${fault}\ndevice_fault . || true`, "bash", out],
      { encoding: "utf8" },
    );
    expect(said).toBe(dead ? `${line}\n` : "");
  } finally {
    rmSync(out, { recursive: true });
  }
});

it.each([
  ["ios", "xcrun simctl terminate booted app.miolos"],
  ["android", "adb shell am force-stop app.miolos"],
])(
  "T-MOB-S1141a closes the app before dia gets a new API (%s)",
  (platform, close) => {
    const [run] = /^run\(\) \{$[\s\S]*?^\}$/m.exec(
      readFileSync(join(__dirname, "../scripts/maestro.sh"), "utf8"),
    )!;
    const stubs = ["xcrun", "adb", "start_api"]
      .map((name) => `${name}() { echo "${name} $*"; }`)
      .join("\n");
    const said = (flow: string) =>
      execFileSync(
        "bash",
        [
          "-c",
          `platform=${platform} out=o tool=/none\n${stubs}\n${run}\nrun x ${flow} 2>/dev/null || true`,
        ],
        { encoding: "utf8" },
      )
        .split("\n")
        .filter(Boolean)
        .map((line) => line.trim());

    expect(said("dia")).toEqual([close, "start_api"]);
    expect(said("sudoku")).toEqual([]);
  },
);

it.each([
  [
    "ios",
    "xcrun simctl ui booted content_size extra-extra-extra-large",
    "xcrun simctl ui booted content_size large",
  ],
  [
    "android",
    "adb shell settings put system font_scale 2.0",
    "adb shell settings put system font_scale 1.0",
  ],
])(
  "T-MOB-S1767 sets the large text, and the shard's end puts it back (%s)",
  (platform, big, normal) => {
    const script = readFileSync(
      join(__dirname, "../scripts/maestro.sh"),
      "utf8",
    );
    const [textSize] = /^text_size\(\) \{$[\s\S]*?^\}$/m.exec(script)!;
    const [cleanup] = /^cleanup\(\) \{$[\s\S]*?^\}$/m.exec(script)!;
    const stubs = ["xcrun", "adb"]
      .map((name) => `${name}() { echo "${name} $*"; }`)
      .join("\n");
    const said = execFileSync(
      "bash",
      [
        "-c",
        `platform=${platform} api=\n${stubs}\n${textSize}\n${cleanup}\ntext_size grande\ncleanup`,
      ],
      { encoding: "utf8" },
    );

    expect(said).toContain(`${big}\n${normal}\n`);
  },
);

it("T-MOB-S1767a resets the screen even when the text size cannot be", () => {
  const script = readFileSync(join(__dirname, "../scripts/maestro.sh"), "utf8");
  const [textSize] = /^text_size\(\) \{$[\s\S]*?^\}$/m.exec(script)!;
  const [cleanup] = /^cleanup\(\) \{$[\s\S]*?^\}$/m.exec(script)!;
  const adb = 'adb() { echo "adb $*"; [[ "$*" != *font_scale* ]]; }';
  const said = execFileSync(
    "bash",
    [
      "-c",
      `set -e\nplatform=android api=\n${adb}\n${textSize}\n${cleanup}\ntrap cleanup EXIT`,
    ],
    { encoding: "utf8" },
  );

  expect(said).toContain("adb shell wm size reset");
  expect(said).toContain("adb shell wm density reset");
});
