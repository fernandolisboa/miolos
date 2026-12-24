import Storage from "expo-sqlite/kv-store";

import { startPlatform, storageOpenMs } from "../src/platform/start-platform";
import { nativePlatform } from "../src/platform/native-platform";

const store = nativePlatform.storage.open()!;

afterEach(() => {
  jest.restoreAllMocks();
});

describe("native storage", () => {
  it("T-MOB-S265 writes through to the database and reads each key from it once", () => {
    Storage.setItemSync("a", "stored");
    const read = jest.spyOn(Storage, "getItemSync");

    expect(store.getItem("a")).toBe("stored");
    expect(store.getItem("a")).toBe("stored");
    expect(store.getItem("absent")).toBeNull();
    expect(store.getItem("absent")).toBeNull();
    expect(read).toHaveBeenCalledTimes(2);

    store.setItem("a", "next");
    expect(store.getItem("a")).toBe("next");
    expect(Storage.getItemSync("a")).toBe("next");

    expect(store.length).toBe(1);
    expect(store.key(0)).toBe("a");
    expect(store.key(1)).toBeNull();

    store.removeItem("a");
    expect(store.getItem("a")).toBeNull();
    expect(store.length).toBe(0);
  });

  it("T-MOB-S265b keeps the old value when a write or a removal throws", () => {
    store.setItem("b", "kept");
    const full = () => {
      throw new Error("disk full");
    };
    jest.spyOn(Storage, "setItemSync").mockImplementation(full);
    jest.spyOn(Storage, "removeItemSync").mockImplementation(full);

    expect(() => store.setItem("b", "lost")).toThrow("disk full");
    expect(() => store.removeItem("b")).toThrow("disk full");
    expect(store.getItem("b")).toBe("kept");
  });

  it("T-MOB-S265e starts with the default settings when the database cannot open", () => {
    const read = jest
      .spyOn(Storage, "getItemSync")
      .mockImplementationOnce(() => {
        throw new Error("cannot open");
      });

    expect(startPlatform).not.toThrow();
    expect(read).toHaveBeenCalledWith("miolos-settings");
    expect(storageOpenMs()).toBeGreaterThanOrEqual(0);
  });

  it("T-MOB-S265c throws while the database cannot open, and reads it once it can", () => {
    Storage.setItemSync("c", "there");
    const read = jest
      .spyOn(Storage, "getItemSync")
      .mockImplementationOnce(() => {
        throw new Error("cannot open");
      });

    expect(nativePlatform.storage.open()).toBe(store);
    expect(() => store.getItem("c")).toThrow("cannot open");
    expect(store.getItem("c")).toBe("there");
    expect(read).toHaveBeenCalledTimes(2);
  });
});
