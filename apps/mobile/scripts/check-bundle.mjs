// Fails if the JS in an `expo export --no-bytecode --no-minify` folder holds the Termo
// answers. The free pool must be there, or the scan is reading the wrong file.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const lists = new URL("../../../packages/games/src/", import.meta.url);

function holds(bundle, list) {
  const source = readFileSync(new URL(list, lists), "utf8");
  const [, words] = /"((?:[^"\\]|\\n){200,})"/.exec(source);
  const runs = words.split("\\n").flatMap((word, at, all) => {
    return at % 50 === 0 ? [all.slice(at, at + 3).join("\\n")] : [];
  });
  return runs.some((run) => bundle.includes(run));
}

const files = globSync(join(process.argv[2], "_expo/static/js/**/*.js"));
const bundle = files.map((file) => readFileSync(file, "utf8")).join("\n");

const pool = holds(bundle, "termo-free/pool.generated.ts");
const answers = holds(bundle, "termo-answers/answers.generated.ts");
console.log(JSON.stringify({ files: files.length, pool, answers }));
process.exitCode = pool && !answers ? 0 : 1;
