// see ADR-0172
import { createServer, type IncomingMessage } from "node:http";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server.js";
import { createViteServer } from "vitest/node";

if (process.env.NODE_ENV === "production" || process.env.VERCEL !== undefined) {
  console.error("the local API never runs in production or on Vercel");
  process.exit(1);
}

let lastMail: unknown;
const network = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  if (new URL(request.url).hostname !== "api.resend.com") {
    return network(request);
  }
  lastMail = await request.json();
  return new Response(null, { status: 200 });
};
Object.assign(process.env, {
  RESEND_API_KEY: "local",
  WEB_ORIGIN: "http://localhost:3000",
});

const root = fileURLToPath(new URL("..", import.meta.url));

const vite = await createViteServer({
  root,
  configFile: false,
  cacheDir: join(tmpdir(), "miolos-local-api"),
  server: { middlewareMode: true, watch: null, ws: false },
  appType: "custom",
  logLevel: "error",
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: "local-db",
      enforce: "pre",
      load: (id) =>
        id === join(root, "src/db.ts")
          ? "export const getDb = () => globalThis.__localDb;"
          : undefined,
    },
  ],
});

async function load<T>(module: string): Promise<T> {
  return (await vite.ssrLoadModule(module)) as T;
}

const { createTestDb } =
  await load<typeof import("@miolos/db/testing")>("@miolos/db/testing");
const { insertDailyPuzzle, todaySaoPaulo } = await load<
  typeof import("@miolos/db/publishing")
>("@miolos/db/publishing");
const { sql } = await load<typeof import("@miolos/db")>("@miolos/db");
const { addDays } = await load<typeof import("@miolos/core")>("@miolos/core");
const { generateBinairo } = await load<typeof import("@miolos/games/binairo")>(
  "@miolos/games/binairo",
);
const { generateDailySudoku } = await load<
  typeof import("@miolos/games/sudoku")
>("@miolos/games/sudoku");
const { generateQueens } = await load<typeof import("@miolos/games/queens")>(
  "@miolos/games/queens",
);

// Boards that are as close to finished as each game's content allows.
function boards() {
  const seeded = { seed: 488, weekday: 1 } as const;

  const binairo = generateBinairo(seeded);
  // Two cells that hold a 1, which is what a first tap writes.
  const open = binairo.solution.flatMap((v, i) => (v === 1 ? [i] : []));
  const sudoku = generateDailySudoku(seeded);

  const nonogramRows = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => row === 0 && col === 0),
  );
  const nonogramClues = [[1], [], [], [], []];

  // The one closed safe cell is the last: mines wall it off from the opening.
  const mines = Array.from({ length: 160 }, (_, i) =>
    [148, 149, 158].includes(i) ? 1 : 0,
  );

  return {
    binairo: {
      ...binairo,
      givens: binairo.solution.map((v, i) =>
        i === open[0] || i === open[1] ? null : v,
      ),
      givensCount: 62,
    },
    sudoku: {
      ...sudoku,
      givens: sudoku.solution.map((v, i) => (i === 0 ? 0 : v)),
      clueCount: 80,
    },
    nonogram: {
      game: "nonogram",
      seed: 488,
      weekday: 1,
      size: 5,
      clues: { size: 5, rows: nonogramClues, cols: nonogramClues },
      reveal: {
        motifId: "local",
        name: "ponto",
        mirrored: false,
        solution: nonogramRows,
      },
    },
    termo: { canonical: "termo", normalized: "termo" },
    crossword: {
      seed: 488,
      grid: Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 5 }, (_, col) =>
          row === 0 && col === 0 ? "a" : null,
        ),
      ),
      entries: [
        {
          number: 1,
          direction: "across",
          row: 0,
          col: 0,
          normalized: "a",
          canonical: "a",
          clue: "A primeira letra",
        },
      ],
    },
    queens: generateQueens(seeded),
    minesweeper: {
      seed: 488,
      weekday: 1,
      rows: 16,
      columns: 10,
      mines,
      start: 0,
    },
  } as const;
}

const { db } = await createTestDb();
Object.assign(globalThis, { __localDb: db });

const today = await todaySaoPaulo(db);
const seeds = boards();
for (const offset of [-400, -40, -2, -1, 0, 1]) {
  const date = addDays(today, offset);
  for (const [game, content] of Object.entries(seeds)) {
    await insertDailyPuzzle(db, {
      game: game as keyof typeof seeds,
      date,
      seed: 488,
      content,
    });
  }
}

type Handler = (request: NextRequest) => unknown;

async function route(request: NextRequest): Promise<Response> {
  const file = join(root, "app", request.nextUrl.pathname, "route.ts");
  if (!existsSync(file)) {
    return new Response(null, { status: 404 });
  }
  const handler = (await load<Record<string, Handler | undefined>>(file))[
    request.method
  ];
  return handler
    ? ((await handler(request)) as Response)
    : new Response(null, { status: 405 });
}

let cut = false;
let lastBearer: string | undefined;

async function count(table: "users" | "completions"): Promise<number> {
  const { rows } = await db.execute(
    sql`select count(*)::int as n from ${sql.identifier(table)}`,
  );
  return Number(rows[0]?.["n"]);
}

async function summary(origin: string): Promise<Response> {
  let streak: unknown = null;
  if (lastBearer !== undefined) {
    const response = await route(
      new NextRequest(new URL("/streak", origin), {
        headers: { authorization: lastBearer },
      }),
    );
    streak = response.ok ? await response.json() : null;
  }
  return Response.json({
    users: await count("users"),
    completions: await count("completions"),
    streak,
  });
}

function cutNetwork(state: string | null): Response {
  if (state !== "cut" && state !== "restored") {
    return new Response(null, { status: 400 });
  }
  cut = state === "cut";
  return Response.json({ cut });
}

async function answer(incoming: IncomingMessage, url: URL): Promise<Response> {
  if (url.pathname === "/__local/network" && incoming.method === "POST") {
    return cutNetwork(url.searchParams.get("state"));
  }
  if (url.pathname === "/__local/summary" && incoming.method === "GET") {
    return summary(url.origin);
  }
  if (url.pathname === "/__local/mail" && incoming.method === "GET") {
    return lastMail === undefined
      ? new Response(null, { status: 404 })
      : Response.json(lastMail);
  }
  lastBearer = incoming.headers.authorization ?? lastBearer;
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) {
    chunks.push(chunk as Buffer);
  }
  const headers = new Headers();
  for (const [name, values] of Object.entries(incoming.headersDistinct)) {
    for (const value of values ?? []) {
      headers.append(name, value);
    }
  }
  return route(
    new NextRequest(url, {
      method: incoming.method,
      headers,
      body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
    }),
  );
}

const server = createServer((incoming, outgoing) => {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  const line = `${incoming.method} ${url.pathname}`;
  if (cut && !url.pathname.startsWith("/__local/")) {
    console.log(`${line} cut`);
    incoming.socket.destroy();
    return;
  }
  void answer(incoming, url)
    .catch((error: unknown) => {
      console.error(error);
      return new Response(null, { status: 500 });
    })
    .then(async (response) => {
      console.log(`${line} ${response.status}`);
      outgoing.statusCode = response.status;
      outgoing.setHeaders(response.headers);
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    });
});

server.listen(Number(process.env.PORT ?? 3001), "127.0.0.1", () => {
  const address = server.address();
  if (address !== null && typeof address === "object") {
    console.log(`local API on http://127.0.0.1:${address.port}`);
  }
});
