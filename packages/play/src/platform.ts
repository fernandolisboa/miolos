export interface KeyValueStore {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface HttpRequest {
  readonly method: "POST" | "DELETE";
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly keepalive?: boolean;
}

export interface HttpResponse {
  readonly ok: boolean;
  readonly status: number;
  json(): Promise<unknown>;
}

export type LifecycleEvent =
  "visibility" | "focus" | "online" | "hide" | "show";

export interface Platform {
  readonly storage: {
    readonly open: () => KeyValueStore | undefined;
    readonly onExternalChange: (listener: () => void) => () => void;
  };
  readonly http: {
    readonly baseUrl: () => string | undefined;
    readonly send: (
      url: string,
      request?: HttpRequest,
    ) => Promise<HttpResponse>;
  };
  readonly lifecycle: {
    readonly isVisible: () => boolean;
    readonly isOnline: () => boolean;
    readonly listen: (
      event: LifecycleEvent,
      listener: () => void,
    ) => () => void;
  };
  readonly runtime: {
    readonly randomSeed: () => number;
  };
}

const neverCalls = () => () => {};

let current: Platform = {
  storage: { open: () => undefined, onExternalChange: neverCalls },
  http: {
    baseUrl: () => undefined,
    send: () => Promise.reject(new Error("no platform is installed")),
  },
  lifecycle: {
    isVisible: () => true,
    isOnline: () => true,
    listen: neverCalls,
  },
  runtime: { randomSeed: () => 0 },
};

export function installPlatform(platform: Platform): void {
  current = platform;
}

export function platform(): Platform {
  return current;
}
