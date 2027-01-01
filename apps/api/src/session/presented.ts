import type { NextRequest } from "next/server";

import { SESSION_COOKIE_NAME } from "./cookie";

type PresentedSession = {
  carrier: "bearer" | "cookie";
  token: string | undefined;
};

// Any Authorization header, even a malformed one, shuts the cookie out.
// see ADR-0166
export function presentedSession(request: NextRequest): PresentedSession {
  const authorization = request.headers.get("authorization");
  if (authorization !== null) {
    return {
      carrier: "bearer",
      token: /^bearer +(\S+)$/i.exec(authorization)?.[1],
    };
  }
  return {
    carrier: "cookie",
    token: request.cookies.get(SESSION_COOKIE_NAME)?.value,
  };
}

export function presentedToken(request: NextRequest): string | undefined {
  return presentedSession(request).token;
}

export function cookieToken(request: NextRequest): string | undefined {
  const { carrier, token } = presentedSession(request);
  return carrier === "cookie" ? token : undefined;
}

export function bearerToken(request: NextRequest): string | undefined {
  const { carrier, token } = presentedSession(request);
  return carrier === "bearer" ? token : undefined;
}
