import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  restoreSubscription,
  subscribeAndStore,
  unsubscribeAndForget,
} from "../src/push/subscribe";
import { webCodeOf, webSources } from "./ts-source";

const clientMock = vi.hoisted(() => ({
  postPushSubscription: vi.fn(() => Promise.resolve(true)),
  deletePushSubscription: vi.fn(() => Promise.resolve(true)),
  dismissPushPrompt: vi.fn(() => Promise.resolve(true)),
  applicationServerKeyBytes: vi.fn(() => new Uint8Array([1, 2, 3])),
}));
vi.mock("../src/push/push-client", () => clientMock);

const ENDPOINT = "https://push.example.org/send/this-install";

function fakeSubscription(unsubscribe: () => Promise<boolean>) {
  return { endpoint: ENDPOINT, unsubscribe: vi.fn(unsubscribe) };
}

function installDeniedBrowser(): void {
  Object.defineProperty(window, "Notification", {
    value: { permission: "denied" },
    configurable: true,
    writable: true,
  });
  const registration = {
    pushManager: {
      subscribe: vi.fn(() => Promise.reject(new Error("NotAllowedError"))),
    },
  };
  Object.defineProperty(navigator, "serviceWorker", {
    value: {
      register: vi.fn(() => Promise.resolve(registration)),
      ready: Promise.resolve(registration),
    },
    configurable: true,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  clientMock.deletePushSubscription.mockImplementation(() =>
    Promise.resolve(true),
  );
});

describe("one subscribe path for the card and the settings toggle, and only the card dismisses (T-WEB-S398)", () => {
  it("a denied subscribe answers denied and stamps nothing on the server", async () => {
    installDeniedBrowser();
    expect(await subscribeAndStore("BKey")).toBe("denied");
    expect(clientMock.dismissPushPrompt).not.toHaveBeenCalled();
    expect(clientMock.postPushSubscription).not.toHaveBeenCalled();
  });

  it("the card and the toggle both call subscribeAndStore, and nothing else subscribes", () => {
    const callers = webSources()
      .filter((file) => webCodeOf(file).includes("subscribeAndStore("))
      .sort();
    expect(callers).toEqual([
      "app/ajustes/reminder-section.tsx",
      "src/play/push-prompt-card.tsx",
      "src/push/subscribe.ts",
    ]);
    expect(
      webSources().filter((file) =>
        webCodeOf(file).includes("pushManager.subscribe("),
      ),
    ).toEqual(["src/push/subscribe.ts"]);
    expect(webCodeOf("src/push/subscribe.ts")).not.toContain(
      "dismissPushPrompt",
    );
    expect(webCodeOf("app/ajustes/reminder-section.tsx")).not.toContain(
      "dismissPushPrompt",
    );
  });
});

describe("turning push off forgets on the server first, then in the browser (T-WEB-S399)", () => {
  it("sends the DELETE before unsubscribe and answers forgotten", async () => {
    const order: string[] = [];
    clientMock.deletePushSubscription.mockImplementation(() => {
      order.push("delete");
      return Promise.resolve(true);
    });
    const subscription = fakeSubscription(() => {
      order.push("unsubscribe");
      return Promise.resolve(true);
    });

    expect(
      await unsubscribeAndForget(subscription as unknown as PushSubscription),
    ).toBe("forgotten");
    expect(clientMock.deletePushSubscription).toHaveBeenCalledWith(ENDPOINT);
    expect(order).toEqual(["delete", "unsubscribe"]);
  });

  it("a failed DELETE keeps the browser subscription untouched", async () => {
    clientMock.deletePushSubscription.mockResolvedValue(false);
    const subscription = fakeSubscription(() => Promise.resolve(true));

    expect(
      await unsubscribeAndForget(subscription as unknown as PushSubscription),
    ).toBe("kept");
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
  });

  it("an unsubscribe that fails after the DELETE is retried once, then reported stranded", async () => {
    const recovers = vi
      .fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error("InvalidStateError"))
      .mockResolvedValueOnce(true);
    const once = fakeSubscription(recovers);
    expect(
      await unsubscribeAndForget(once as unknown as PushSubscription),
    ).toBe("forgotten");
    expect(recovers).toHaveBeenCalledTimes(2);

    const never = fakeSubscription(() => Promise.resolve(false));
    expect(
      await unsubscribeAndForget(never as unknown as PushSubscription),
    ).toBe("stranded");
    expect(never.unsubscribe).toHaveBeenCalledTimes(2);
  });
});

describe("a browser that changed account registers the subscription it already has (T-WEB-S1861)", () => {
  function installBrowser(subscription: unknown): void {
    vi.stubGlobal("Notification", { permission: "granted" });
    vi.stubGlobal("PushManager", class {});
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        getRegistration: () =>
          Promise.resolve({
            pushManager: {
              getSubscription: () => Promise.resolve(subscription),
            },
          }),
      },
      configurable: true,
    });
  }

  function heldSubscription() {
    return {
      ...fakeSubscription(() => Promise.resolve(true)),
      toJSON: () => ({ keys: { p256dh: "p256dh-key", auth: "auth-key" } }),
    };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts the existing subscription and keeps it", async () => {
    const subscription = heldSubscription();
    installBrowser(subscription);
    await restoreSubscription();
    expect(clientMock.postPushSubscription).toHaveBeenCalledExactlyOnceWith({
      endpoint: ENDPOINT,
      keys: { p256dh: "p256dh-key", auth: "auth-key" },
    });
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
  });

  it("keeps a subscription the server stores on the second try", async () => {
    clientMock.postPushSubscription.mockResolvedValueOnce(false);
    const subscription = heldSubscription();
    installBrowser(subscription);
    await restoreSubscription();
    expect(clientMock.postPushSubscription).toHaveBeenCalledTimes(2);
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
  });

  it("drops a subscription the server refused twice, so the browser reads off", async () => {
    clientMock.postPushSubscription
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false);
    const subscription = heldSubscription();
    installBrowser(subscription);
    await restoreSubscription();
    expect(subscription.unsubscribe).toHaveBeenCalledOnce();
  });

  it("does nothing without a subscription, without push support, or when the browser read fails", async () => {
    installBrowser(null);
    await restoreSubscription();
    Object.defineProperty(navigator, "serviceWorker", {
      value: { getRegistration: () => Promise.reject(new Error("blocked")) },
      configurable: true,
    });
    await restoreSubscription();
    vi.unstubAllGlobals();
    await restoreSubscription();
    expect(clientMock.postPushSubscription).not.toHaveBeenCalled();
  });
});
