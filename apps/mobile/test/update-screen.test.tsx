import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Linking, Platform } from "react-native";

import config from "../app.config";
import { UpdateScreen } from "../src/update/update-screen";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("update screen", () => {
  it("T-MOB-S174 says why, offers one button and puts the screen reader on the title", async () => {
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent");
    await render(<UpdateScreen />);

    const title = screen.getByRole("header", { name: "Saiu Miolos novo" });
    expect(title).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Esta versão ficou na edição de ontem. Baixe a nova para continuar jogando.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(focus).toHaveBeenCalledTimes(1);
    const [target, event] = focus.mock.calls[0] ?? [];
    expect(event).toBe("focus");
    expect(target).toHaveProperty("props.children", "Saiu Miolos novo");
  });

  it.each([
    ["ios", "Abrir a App Store", "https://apps.apple.com/br"],
    [
      "android",
      "Abrir o Google Play",
      `https://play.google.com/store/apps/details?id=${config.android?.package}`,
    ],
  ] as const)(
    "T-MOB-S175 opens the %s store, and survives a store that will not open",
    async (os, label, url) => {
      jest.replaceProperty(Platform, "OS", os);
      const openURL = jest
        .spyOn(Linking, "openURL")
        .mockClear()
        .mockRejectedValue(new Error("no store"));
      await render(<UpdateScreen />);
      const button = screen.getByRole("button", { name: label });

      await fireEvent.press(button);
      await fireEvent.press(button);

      expect(openURL.mock.calls).toEqual([[url], [url]]);
    },
  );
});
