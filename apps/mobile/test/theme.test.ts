import { Appearance } from "react-native";

import { getThemeChoice, setThemeChoice } from "../src/theme";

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
