import type { SessionResponse } from "@miolos/core";

export const API_URL = "https://api.example.test";

export const TOKENS = ["a", "b", "c"].map((letter) => letter.repeat(43));

export const SESSION: SessionResponse = {
  userId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  created: true,
};

export type Route = (sent: Sent) => Promise<Response>;

export interface Sent {
  readonly path: string;
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: unknown;
}

export function reply(status: number, body: unknown): Promise<Response> {
  return Promise.resolve({
    ok: status === 200,
    status,
    text: () =>
      Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)),
  } as Response);
}

export const noAnswer = (): Promise<Response> =>
  Promise.reject(new TypeError("offline"));

export const never = () => new Promise<Response>(() => {});

export function held() {
  let resolve: (response: Promise<Response>) => void = () => {};
  const promise = new Promise<Response>((done) => {
    resolve = done;
  });
  return { route: () => promise, resolve };
}

export const bearerOf = ({ headers }: Sent): string | undefined =>
  headers.Authorization?.replace("Bearer ", "");

export function fakeApi(routes: Record<string, Route>) {
  const sent: Sent[] = [];
  let mints = 0;
  const mint: Route = () =>
    reply(200, { ...SESSION, sessionToken: TOKENS[mints++] });
  const table: Record<string, Route> = {
    "/session/native": mint,
    "/session": () => reply(200, SESSION),
    "/app/status": () => reply(200, { updateRequired: false }),
    ...routes,
  };
  jest.spyOn(global, "fetch").mockImplementation((input, init) => {
    const path = (input as string).replace(API_URL, "");
    const body = init?.body as string | undefined;
    const request: Sent = {
      path,
      method: init?.method ?? "GET",
      headers: init?.headers as Record<string, string>,
      body: body === undefined ? undefined : JSON.parse(body),
    };
    sent.push(request);
    return (table[path] ?? (() => reply(404, {})))(request);
  });
  return {
    routes: table,
    mint,
    sent,
    to: (path: string) => sent.filter((request) => request.path === path),
  };
}
