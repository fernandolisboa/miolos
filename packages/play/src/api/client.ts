import { apiErrorResponseSchema } from "@miolos/core";
import type { ZodType } from "zod";

import { platform, type HttpRequest, type HttpResponse } from "../platform";

export function apiBaseUrl(absence: string): string | undefined {
  const url = platform().http.baseUrl();
  if (!url) {
    console.error(`the API URL is unset: ${absence}`);
    return undefined;
  }
  return url;
}

// Every failure path answers undefined: see ADR-0072 consequence (j).
export async function apiGet<T>(
  path: string,
  schema: ZodType<T>,
  absence: string,
): Promise<T | undefined> {
  const base = apiBaseUrl(absence);
  if (!base) {
    return undefined;
  }
  try {
    const response = await platform().http.send(`${base}${path}`);
    return response.ok ? await parseJsonResponse(response, schema) : undefined;
  } catch {
    return undefined;
  }
}

export async function parseJsonResponse<T>(
  response: HttpResponse,
  schema: ZodType<T>,
): Promise<T | undefined> {
  try {
    const parsed = schema.safeParse(await response.json());
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

async function sendJson(
  method: HttpRequest["method"],
  url: string,
  body: string,
): Promise<HttpResponse | undefined> {
  try {
    return await platform().http.send(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body,
    });
  } catch {
    return undefined;
  }
}

export async function postJson(
  url: string,
  body: string,
): Promise<HttpResponse | undefined> {
  return await sendJson("POST", url, body);
}

async function apiSend(
  method: HttpRequest["method"],
  path: string,
  body: unknown,
  absence: string,
): Promise<HttpResponse | undefined> {
  const base = apiBaseUrl(absence);
  if (!base) {
    return undefined;
  }
  let payload: string;
  try {
    payload = JSON.stringify(body);
  } catch {
    return undefined;
  }
  return await sendJson(method, `${base}${path}`, payload);
}

export async function apiPostRaw(
  path: string,
  body: unknown,
  absence: string,
): Promise<HttpResponse | undefined> {
  return await apiSend("POST", path, body, absence);
}

export async function apiDeleteRaw(
  path: string,
  body: unknown,
  absence: string,
): Promise<HttpResponse | undefined> {
  return await apiSend("DELETE", path, body, absence);
}

async function apiSendParsed<T>(
  method: HttpRequest["method"],
  path: string,
  body: unknown,
  schema: ZodType<T>,
  absence: string,
): Promise<T | undefined> {
  const response = await apiSend(method, path, body, absence);
  return response?.ok ? await parseJsonResponse(response, schema) : undefined;
}

export async function apiPostParsed<T>(
  path: string,
  body: unknown,
  schema: ZodType<T>,
  absence: string,
): Promise<T | undefined> {
  return await apiSendParsed("POST", path, body, schema, absence);
}

export async function apiDeleteParsed<T>(
  path: string,
  body: unknown,
  schema: ZodType<T>,
  absence: string,
): Promise<T | undefined> {
  return await apiSendParsed("DELETE", path, body, schema, absence);
}

export async function apiConfirm<T>(
  path: string,
  done: ZodType<T>,
  alreadyDone: string,
  absence: string,
): Promise<boolean> {
  const response = await apiPostRaw(path, { confirm: true }, absence);
  if (response?.status === 409) {
    const refusal = await parseJsonResponse(response, apiErrorResponseSchema);
    return refusal?.error === alreadyDone;
  }
  return (
    response?.ok === true &&
    (await parseJsonResponse(response, done)) !== undefined
  );
}

export async function apiPost(
  path: string,
  body: unknown,
  absence: string,
): Promise<boolean> {
  return (await apiPostRaw(path, body, absence))?.ok === true;
}

export async function apiDelete(
  path: string,
  body: unknown,
  absence: string,
): Promise<boolean> {
  return (await apiDeleteRaw(path, body, absence))?.ok === true;
}
