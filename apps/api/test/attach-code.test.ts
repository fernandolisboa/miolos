import { nativeAttachConfirmResponseSchema } from "@miolos/core";
import { eq, sessions, sql, users } from "@miolos/db";
import { createTestDb } from "@miolos/db/testing";
import { attachTokens } from "@miolos/db/user";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { POST as deletePost } from "../app/account/delete/route";
import { POST as detachPost } from "../app/account/detach-email/route";
import * as confirmCodeRoute from "../app/attach/confirm-code/route";
import { POST as confirmPost } from "../app/attach/confirm/route";
import * as requestCodeRoute from "../app/attach/request-code/route";
import { POST as requestPost } from "../app/attach/request/route";
import * as nativeRoute from "../app/session/native/route";
import { generateSignInCode } from "../src/attach/code";
import { SESSION_COOKIE_NAME } from "../src/session/cookie";
import { requireUserId } from "../src/session/service";
import { generateSessionToken, hashSessionToken } from "../src/session/token";

type Session = { token: string; userId: string };
type Mail = { to: string[]; subject: string; text: string };
type Handler = (request: NextRequest) => Promise<Response>;

const WEB = "https://miolos.app";
const EMAIL = "jogadora@example.com";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

vi.mock("../src/db", () => ({
  getDb: () => ctx.db,
}));

const holderLookup = vi.hoisted(() => ({
  before: undefined as (() => Promise<unknown>) | undefined,
}));
vi.mock("../src/attach/service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/attach/service")>();
  const findVerifiedHolder: typeof actual.findVerifiedHolder = async (
    db,
    email,
  ) => {
    await holderLookup.before?.();
    return actual.findVerifiedHolder(db, email);
  };
  return { ...actual, findVerifiedHolder };
});

let mails: Mail[];
let resendStatus: number;

beforeAll(async () => {
  ctx = await createTestDb();
}, 30_000);

beforeEach(async () => {
  await ctx.db.execute(sql`truncate table users, attach_tokens cascade`);
  mails = [];
  resendStatus = 200;
  vi.stubEnv("WEB_ORIGIN", WEB);
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubGlobal("fetch", (url: string, init: { body: string }) => {
    expect(url).toBe("https://api.resend.com/emails");
    mails.push(JSON.parse(init.body) as Mail);
    return Promise.resolve(new Response(null, { status: resendStatus }));
  });
});

afterEach(() => {
  holderLookup.before = undefined;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await ctx.close();
});

async function addSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  await ctx.db
    .insert(sessions)
    .values({ tokenHash: await hashSessionToken(token), userId });
  return token;
}

async function createSession(
  values: Partial<typeof users.$inferInsert> = {},
): Promise<Session> {
  const [user] = await ctx.db.insert(users).values(values).returning();
  if (!user) {
    throw new Error("users insert returned no row");
  }
  return { token: await addSession(user.id), userId: user.id };
}

const held = { email: EMAIL, emailVerifiedAt: new Date() };

function send(
  handler: Handler,
  session: { bearer?: string; cookie?: string },
  body: unknown,
  { method = "POST", ...extra }: Record<string, string> = {},
): Promise<Response> {
  const headers = new Headers({ "content-type": "application/json", ...extra });
  if (session.bearer !== undefined) {
    headers.set("authorization", `Bearer ${session.bearer}`);
  }
  if (session.cookie !== undefined) {
    headers.set("cookie", `${SESSION_COOKIE_NAME}=${session.cookie}`);
  }
  return handler(
    new NextRequest("http://localhost:3001/", {
      method,
      headers,
      body: JSON.stringify(body),
    }),
  );
}

const asking = (email: string) => ({
  email,
  recoveryConsent: true,
  reminderConsent: false,
});

const requestCode = (bearer: string, email = EMAIL) =>
  send(requestCodeRoute.POST, { bearer }, asking(email));

const requestLink = (bearer: string, email = EMAIL) =>
  send(requestPost, { bearer }, asking(email));

const confirmCode = (bearer: string, code: string) =>
  send(confirmCodeRoute.POST, { bearer }, { code });

const endSession = (bearer: string) =>
  send(nativeRoute.DELETE, { bearer }, { confirm: true }, { method: "DELETE" });

async function sentCode(bearer: string, email = EMAIL): Promise<string> {
  const response = await requestCode(bearer, email);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sent: true });
  return /^\d{8}$/m.exec(mails.at(-1)?.text ?? "")?.[0] ?? "no code";
}

async function confirmLinkInBrowser(session: Session): Promise<string> {
  expect((await requestLink(session.token)).status).toBe(200);
  const link = /token=(\S+)/.exec(mails.at(-1)?.text ?? "")?.[1];
  const response = await send(confirmPost, {}, { token: link });
  expect(response.status).toBe(200);
  const cookie = response.headers.get("set-cookie") ?? "";
  return /miolos_session=([^;]+)/.exec(cookie)?.[1] ?? "no cookie";
}

const wrongCode = (code: string) => (code === "00000000" ? "1" : "0").repeat(8);

async function opened(response: Response) {
  expect(response.status).toBe(200);
  return nativeAttachConfirmResponseSchema.parse(await response.json());
}

async function refused(
  response: Response,
  status: number,
  error: string,
): Promise<void> {
  expect(await response.json()).toEqual({ error });
  expect(response.status).toBe(status);
}

const owner = (token: string) => requireUserId(ctx.db, token);

async function guessesLeft(): Promise<(number | null)[]> {
  const rows = await ctx.db
    .select({ left: attachTokens.attemptsLeft })
    .from(attachTokens)
    .orderBy(attachTokens.createdAt);
  return rows.map((row) => row.left);
}

const age = (interval: string) =>
  ctx.db.execute(
    sql`update attach_tokens set created_at = now() - ${interval}::interval`,
  );

describe("signing in to the app with a code sent by e-mail (ADR-0203)", () => {
  it("T-API-S1268: a code gives a new e-mail to the account that asked, which leaves with the fresh token only, in a body no page can read", async () => {
    const app = await createSession();
    const second = await addSession(app.userId);
    const code = await sentCode(app.token, " Jogadora@Example.com ");
    expect(mails.map((mail) => mail.to)).toEqual([[EMAIL]]);
    const [row] = await ctx.db.select().from(attachTokens);
    expect(row).toMatchObject({
      tokenHash: await hashSessionToken(`${app.userId}:${code}`),
      email: EMAIL,
      attemptsLeft: 5,
    });

    const response = await confirmCode(app.token, code);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { merged, sessionToken } = await opened(response);

    expect(merged).toBe(false);
    expect(await owner(sessionToken)).toBe(app.userId);
    expect(await owner(app.token)).toBeUndefined();
    expect(await owner(second)).toBeUndefined();
    const [user] = await ctx.db.select().from(users);
    expect(user?.email).toBe(EMAIL);
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date);
    expect(user?.recoveryConsentAt).toBeInstanceOf(Date);
    expect(user?.reminderConsentAt).toBeNull();
  });

  it("T-API-S1269: a code for an e-mail another account holds opens that account, whose other sessions stay", async () => {
    const site = await createSession(held);
    const app = await createSession();

    const { merged, sessionToken } = await opened(
      await confirmCode(app.token, await sentCode(app.token)),
    );
    expect(merged).toBe(true);
    expect(await owner(sessionToken)).toBe(site.userId);
    expect(await owner(site.token)).toBe(site.userId);
    expect(await owner(app.token)).toBeUndefined();
  });

  it("T-API-S1270: the code in the app first, then the link on the site: both sessions live on one account", async () => {
    const app = await createSession();
    const { sessionToken } = await opened(
      await confirmCode(app.token, await sentCode(app.token)),
    );
    const cookie = await confirmLinkInBrowser(await createSession());

    expect(await owner(sessionToken)).toBe(app.userId);
    expect(await owner(cookie)).toBe(app.userId);
  });

  it("T-API-S1271: the link on the site first, then the code in the app: both sessions live on one account", async () => {
    const site = await createSession();
    const cookie = await confirmLinkInBrowser(site);
    const app = await createSession();
    const { sessionToken } = await opened(
      await confirmCode(app.token, await sentCode(app.token)),
    );

    expect(await owner(cookie)).toBe(site.userId);
    expect(await owner(sessionToken)).toBe(site.userId);
  });

  it("T-API-S1272: a code opens nothing for any account but the one that asked, and its guesses stay whole", async () => {
    const app = await createSession();
    const stranger = await createSession();
    const code = await sentCode(app.token);

    await refused(
      await confirmCode(stranger.token, code),
      410,
      "invalid-or-expired",
    );
    const own = await sentCode(stranger.token, "outra@example.com");
    expect(own).not.toBe(code);
    await refused(await confirmCode(stranger.token, code), 422, "wrong-code");

    expect(await guessesLeft()).toEqual([5, 4]);
    await opened(await confirmCode(app.token, code));
  });
});

describe("guesses at a code (ADR-0203)", () => {
  it("T-API-S1273: five wrong guesses end every live code of the account; the right one costs the others a guess", async () => {
    const app = await createSession();
    const first = await sentCode(app.token);
    const second = await sentCode(app.token);
    const wrong = wrongCode(first) === second ? "22222222" : wrongCode(first);

    for (let i = 0; i < 4; i += 1) {
      await refused(await confirmCode(app.token, wrong), 422, "wrong-code");
    }
    expect(await guessesLeft()).toEqual([1, 1]);
    await refused(
      await confirmCode(app.token, wrong),
      410,
      "invalid-or-expired",
    );
    expect(await guessesLeft()).toEqual([0, 0]);
    for (const code of [first, second]) {
      await refused(
        await confirmCode(app.token, code),
        410,
        "invalid-or-expired",
      );
    }

    const third = await sentCode(app.token);
    await ctx.db
      .update(attachTokens)
      .set({ attemptsLeft: 3 })
      .where(
        eq(
          attachTokens.tokenHash,
          await hashSessionToken(`${app.userId}:${first}`),
        ),
      );
    await opened(await confirmCode(app.token, third));
    expect(await guessesLeft()).toEqual([2, 0, 0]);
  });

  it("T-API-S1274: ten wrong guesses at once count as five", async () => {
    const app = await createSession();
    const code = await sentCode(app.token);

    const answers = await Promise.all(
      Array.from({ length: 10 }, () => confirmCode(app.token, wrongCode(code))),
    );
    const statuses = answers.map((answer) => answer.status).sort();
    expect(statuses).toEqual([
      ...Array<number>(6).fill(410),
      ...Array<number>(4).fill(422),
    ]);
    expect(await guessesLeft()).toEqual([0]);
    await refused(
      await confirmCode(app.token, code),
      410,
      "invalid-or-expired",
    );
  });

  it("T-API-S1275: the same right code sent twice at once works once", async () => {
    await createSession(held);
    const app = await createSession();
    const code = await sentCode(app.token);

    const answers = await Promise.all([
      confirmCode(app.token, code),
      confirmCode(app.token, code),
    ]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 410]);
  });

  it("T-API-S1276: a code is refused after 30 minutes, and when it was asked before the e-mail was removed", async () => {
    const app = await createSession();
    const late = await sentCode(app.token);
    await age("31 minutes");
    await refused(
      await confirmCode(app.token, late),
      410,
      "invalid-or-expired",
    );

    const before = await sentCode(app.token);
    const signedIn = await opened(
      await confirmCode(app.token, await sentCode(app.token)),
    );
    const removed = await send(
      detachPost,
      { bearer: signedIn.sessionToken },
      { confirm: true },
    );
    expect(removed.status).toBe(200);
    await refused(
      await confirmCode(signedIn.sessionToken, before),
      410,
      "invalid-or-expired",
    );
  });
});

describe("three sends an hour, for links and codes together (ADR-0203)", () => {
  it.each([
    ["codes from one account", true, requestCode],
    ["codes to one e-mail", false, requestCode],
    ["links from one account", true, requestLink],
    ["links to one e-mail", false, requestLink],
  ])(
    "T-API-S1277: 20 %s asked at once never send more than 3",
    async (_label, sameAccount, request) => {
      const app = await createSession();
      const answers = await Promise.all(
        Array.from({ length: 20 }, async (_, i) =>
          sameAccount
            ? request(app.token, `jogadora${i}@example.com`)
            : request((await createSession()).token),
        ),
      );

      const passed = answers.filter((answer) => answer.status === 200);
      expect(passed.length).toBeLessThanOrEqual(3);
      expect(mails).toHaveLength(passed.length);
      expect(await guessesLeft()).toHaveLength(passed.length);
      for (const answer of answers) {
        expect([200, 429]).toContain(answer.status);
      }
    },
  );

  it("T-API-S1278: three in a row pass and the fourth is 429, whether links or codes, and a send that failed counts", async () => {
    const app = await createSession();
    await sentCode(app.token);
    expect((await requestLink(app.token)).status).toBe(200);
    resendStatus = 500;
    await refused(await requestCode(app.token), 502, "email-send-failed");

    resendStatus = 200;
    for (const request of [requestCode, requestLink]) {
      await refused(await request(app.token), 429, "too-many-requests");
      await refused(
        await request((await createSession()).token),
        429,
        "too-many-requests",
      );
    }
    expect(mails).toHaveLength(3);
    expect(await guessesLeft()).toEqual([5, null, 5]);

    await age("61 minutes");
    await sentCode(app.token);
    expect(await guessesLeft()).toEqual([5]);
  });

  it("T-API-S1279: deleting the account does not give its e-mail more sends, and leaves no address behind", async () => {
    for (let i = 0; i < 3; i += 1) {
      const app = await createSession();
      await sentCode(app.token);
      const gone = await send(
        deletePost,
        { bearer: app.token },
        { confirm: true },
      );
      expect(gone.status).toBe(200);
    }

    const fresh = await createSession();
    for (const request of [requestCode, requestLink]) {
      await refused(await request(fresh.token), 429, "too-many-requests");
    }
    expect((await requestCode(fresh.token, "outra@example.com")).status).toBe(
      200,
    );
    await ctx.db.delete(users).where(eq(users.id, fresh.userId));

    const mark = `sha256:${await hashSessionToken(EMAIL)}`;
    const rows = await ctx.db.select().from(attachTokens);
    expect(rows.map((row) => row.userId)).toEqual([null, null, null, null]);
    expect(rows.map((row) => row.email).sort()).toEqual(
      [mark, mark, mark, "outra@example.com"].sort(),
    );
  });

  it("T-API-S1279b: an account that took a phone in by code leaves no address behind either, and its e-mail no more sends", async () => {
    await createSession(held);
    const app = await createSession();
    await sentCode(app.token, "errada@example.com");
    const { sessionToken } = await opened(
      await confirmCode(app.token, await sentCode(app.token)),
    );
    const addresses = async () =>
      (await ctx.db.select().from(attachTokens)).map(({ userId, email }) => [
        userId,
        email.startsWith("sha256:"),
      ]);
    expect(await addresses()).toEqual([
      [null, true],
      [null, true],
    ]);

    await send(deletePost, { bearer: sessionToken }, { confirm: true });
    expect(await ctx.db.select({ email: users.email }).from(users)).toEqual([
      { email: null },
    ]);

    for (let i = 0; i < 2; i += 1) {
      await sentCode((await createSession()).token);
    }
    await refused(
      await requestCode((await createSession()).token),
      429,
      "too-many-requests",
    );
  });

  it("T-API-S1279c: what another account asked for the deleted account's e-mail is scrambled too, opens nothing and still counts", async () => {
    const holder = await createSession(held);
    const [coded, linked, apart] = [
      await createSession(),
      await createSession(),
      await createSession(),
    ];
    const code = await sentCode(coded.token);
    expect((await requestLink(linked.token)).status).toBe(200);
    await sentCode(apart.token, "outra@example.com");
    const end = { confirm: true };
    expect((await send(deletePost, { bearer: holder.token }, end)).status).toBe(
      200,
    );

    const mark = `sha256:${await hashSessionToken(EMAIL)}`;
    const rows = await ctx.db.select().from(attachTokens);
    expect(new Map(rows.map(({ email, userId }) => [email, userId]))).toEqual(
      new Map([
        [mark, null],
        ["outra@example.com", apart.userId],
      ]),
    );
    await refused(
      await confirmCode(coded.token, code),
      410,
      "invalid-or-expired",
    );
    expect((await requestCode(coded.token)).status).toBe(200);
    await refused(await requestCode(linked.token), 429, "too-many-requests");
  });

  it("T-API-S1279a: a link asked by an account that was then deleted opens nothing", async () => {
    const site = await createSession();
    await requestLink(site.token);
    const link = /token=(\S+)/.exec(mails[0]?.text ?? "")?.[1];
    await send(deletePost, { bearer: site.token }, { confirm: true });

    await refused(
      await send(confirmPost, {}, { token: link }),
      410,
      "invalid-or-expired",
    );
    expect(await guessesLeft()).toEqual([null]);
  });
});

describe("the doors to the three endpoints (ADR-0203)", () => {
  const doors: [string, Handler, unknown, Record<string, string>][] = [
    ["request-code", requestCodeRoute.POST, asking(EMAIL), {}],
    ["confirm-code", confirmCodeRoute.POST, { code: "12345678" }, {}],
    [
      "session/native",
      nativeRoute.DELETE,
      { confirm: true },
      { method: "DELETE" },
    ],
  ];

  it.each(doors)(
    "T-API-S1281: %s takes the bearer only, and refuses another site, another content type and another body",
    async (_name, handler, body, method) => {
      const { token } = await createSession();
      await refused(
        await send(handler, { cookie: token }, body, method),
        401,
        "no-session",
      );
      await refused(
        await send(
          handler,
          { bearer: generateSessionToken(), cookie: token },
          body,
          method,
        ),
        401,
        "no-session",
      );
      await refused(
        await send(handler, { bearer: token }, body, {
          ...method,
          "sec-fetch-site": "cross-site",
        }),
        403,
        "cross-site",
      );
      await refused(
        await send(handler, { bearer: token }, body, {
          ...method,
          "content-type": "text/plain",
        }),
        415,
        "unsupported-media-type",
      );
      await refused(
        await send(handler, { bearer: token }, {}, method),
        400,
        "invalid-body",
      );
      expect(await owner(token)).toBeDefined();
      expect(mails).toHaveLength(0);
    },
  );

  it("T-API-S1281a: neither code endpoint answers a preflight", () => {
    for (const route of [requestCodeRoute, confirmCodeRoute]) {
      expect(Object.keys(route).sort()).toEqual(["POST", "dynamic"]);
    }
  });

  it("T-API-S1281b: asking is 409 with any e-mail on the account, its own included, and 503 with no mail key", async () => {
    const site = await createSession(held);
    for (const email of [EMAIL, "outra@example.com"]) {
      await refused(
        await requestCode(site.token, email),
        409,
        "email-already-attached",
      );
    }
    const app = await createSession();
    vi.stubEnv("RESEND_API_KEY", undefined);
    await refused(await requestCode(app.token), 503, "email-unconfigured");
    expect(await guessesLeft()).toEqual([]);
    expect(mails).toHaveLength(0);
  });

  it("T-API-S1282: an account with Google linked takes a free e-mail and keeps Google, and never joins the account that holds one", async () => {
    const app = await createSession({ googleId: "sub-1" });
    const code = await sentCode(app.token);
    const { merged, sessionToken } = await opened(
      await confirmCode(app.token, code),
    );
    expect(merged).toBe(false);
    expect(await owner(sessionToken)).toBe(app.userId);
    const [user] = await ctx.db.select().from(users);
    expect(user).toMatchObject({ email: EMAIL, googleId: "sub-1" });

    const other = await createSession({ googleId: "sub-2" });
    await refused(
      await confirmCode(other.token, await sentCode(other.token)),
      409,
      "sign-in-attached",
    );
    expect(await owner(other.token)).toBe(other.userId);
    expect(await owner(sessionToken)).toBe(app.userId);
  });

  it("T-API-S1282a: a session that ends during the confirm no longer proves a Google account, and nothing is written", async () => {
    const app = await createSession({ googleId: "sub-1" });
    await addSession(app.userId);
    const code = await sentCode(app.token);
    const tokenHash = await hashSessionToken(app.token);
    holderLookup.before = () =>
      ctx.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));

    await refused(await confirmCode(app.token, code), 409, "other-browser");
    const [user] = await ctx.db.select().from(users);
    expect(user?.email).toBeNull();
  });

  it("T-API-S1283: signing out ends this session alone, and only on an account with an e-mail", async () => {
    for (const without of [{}, { googleId: "sub-1" }]) {
      const { token, userId } = await createSession(without);
      await refused(await endSession(token), 409, "no-email");
      expect(await owner(token)).toBe(userId);
    }

    const app = await createSession(held);
    const site = await addSession(app.userId);
    const ended = await endSession(app.token);
    expect(ended.status).toBe(200);
    expect(await ended.json()).toEqual({ ended: true });
    expect(await owner(app.token)).toBeUndefined();
    expect(await owner(site)).toBe(app.userId);
    await refused(await endSession(app.token), 401, "no-session");
  });
});

describe("the code and its e-mail (ADR-0203)", () => {
  it("T-API-S1284: the e-mail puts the code in its subject and alone on a line, says how long it lasts and to keep it private", async () => {
    const app = await createSession();
    const code = await sentCode(app.token);
    expect(mails).toEqual([
      {
        from: "Miolos <miolos@filx.app>",
        to: [EMAIL],
        subject: `${code} é o seu código do Miolos`,
        text: [
          "Olá!",
          "",
          "Digite este código no aplicativo do Miolos para entrar com este e-mail:",
          "",
          code,
          "",
          "Ele vale por 30 minutos e funciona uma única vez.",
          "Não passe este código para ninguém, nem para quem disser que é do Miolos: quem tem o código entra na sua conta.",
          "Não pediu? É só ignorar. Sem o código, nada acontece.",
          "",
          "-- ",
          "O Miolos é feito pela FILX Tecnologia.",
        ].join("\n"),
      },
    ]);
  });

  it("T-API-S1284a: a draw past the last whole hundred million is thrown away, and a small one keeps its zeros", () => {
    const draws = [4_294_967_295, 4_200_000_000, 4_100_000_042];
    vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      (array as unknown as Uint32Array)[0] = draws.shift() ?? 0;
      return array;
    });
    expect(generateSignInCode()).toBe("00000042");
    expect(draws).toEqual([]);
  });
});
