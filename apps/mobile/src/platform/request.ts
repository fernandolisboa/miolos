import { APP_HEADER, formatAppHeader, type AppPlatform } from "@miolos/core";
import type { HttpRequest, HttpResponse } from "@miolos/play/platform";
import Constants from "expo-constants";
import { Platform as Device } from "react-native";

const REQUEST_LIMIT_MS = 15_000;

export const appPlatform = (): AppPlatform =>
  Device.OS === "ios" ? "ios" : "android";

export const apiUrl = (): string | undefined =>
  // Expo inlines only this literal expression.
  process.env.EXPO_PUBLIC_API_URL as string | undefined;

async function exchange(
  url: string,
  request: Partial<HttpRequest> | undefined,
  signal: AbortSignal,
): Promise<HttpResponse> {
  const response = await fetch(url, {
    ...request,
    headers: {
      ...request?.headers,
      [APP_HEADER]: formatAppHeader({
        platform: appPlatform(),
        version: Constants.expoConfig?.version ?? "",
      }),
    },
    // Expo's fetch sends cookies unless told not to.
    credentials: "omit",
    redirect: "error",
    signal,
  });
  const { ok, status } = response;
  const body = await response.text();
  return {
    ok,
    status,
    json: () =>
      new Promise((resolve) => {
        resolve(JSON.parse(body));
      }),
  };
}

export async function sendRequest(
  url: string,
  request?: Partial<HttpRequest>,
): Promise<HttpResponse> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error("the API did not answer in time"));
      controller.abort();
    }, REQUEST_LIMIT_MS);
  });
  try {
    return await Promise.race([
      exchange(url, request, controller.signal),
      limit,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
