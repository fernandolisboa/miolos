import { apiErrorResponseSchema } from "@miolos/core";

import { corsHeaders } from "../cors";

const NO_STORE = { "Cache-Control": "no-store" };

export function errorResponse(status: number, error: string): Response {
  return Response.json(apiErrorResponseSchema.parse({ error }), {
    status,
    headers: corsHeaders({ credentials: true }),
  });
}

export function readResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      ...corsHeaders({ credentials: true }),
      ...NO_STORE,
    },
  });
}

export function appResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

export function appErrorResponse(status: number, error: string): Response {
  return appResponse(apiErrorResponseSchema.parse({ error }), status);
}

export function readErrorResponse(status: number, error: string): Response {
  return readResponse(apiErrorResponseSchema.parse({ error }), status);
}
