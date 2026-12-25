import { Appearance } from "react-native";

import { getThemeChoice, mix, setThemeChoice } from "../src/theme";

describe("theme choice", () => {
  it("T-MOB-S11 maps system to the follow-system override", () => {
    const set = jest
      .spyOn(Appearance, "setColorScheme")
      .mockImplementation(() => undefined);
    expect(getThemeChoice()).toBe("system");
    setThemeChoice("dark");
    expect(set).toHaveBeenLastCalledWith("dark");
    expect(getThemeChoice()).toBe("dark");
    setThemeChoice("system");
    expect(set).toHaveBeenLastCalledWith("auto");
  });
});

describe("mixed colours", () => {
  it("T-MOB-S1001 mixes in sRGB, as the site's color-mix does, and stays opaque", () => {
    expect(mix("white", "#3A332A", 0.4)).toBe("#89857F");
    expect(mix("black", "#FBF7EF", 0.28)).toBe("#B5B2AC");
    expect(mix("#9E3B2F", "#000000", 0)).toBe("#000000");
    expect(mix("#0A0B0C", "#FFFFFF", 1)).toBe("#0A0B0C");
  });
});
