import { renderRouter, screen } from "expo-router/testing-library";

import Layout from "../src/app/_layout";
import Gallery from "../src/app/galeria";
import Home from "../src/app/index";
import Engine from "../src/app/motor";
import { flags } from "../src/dev/flags";

jest.mock("../src/dev/flags", () => ({ flags: { devScreens: false } }));

const routes = {
  _layout: Layout,
  index: Home,
  galeria: Gallery,
  motor: Engine,
};

describe("dev screens", () => {
  it("T-MOB-S15 are unreachable and unlinked without the flag", async () => {
    flags.devScreens = false;
    await renderRouter(routes, { initialUrl: "/galeria" });
    expect(screen).not.toHavePathname("/galeria");
    expect(screen.queryByText("Galeria")).toBeNull();
    expect(screen.queryByTestId("gallery-button")).toBeNull();
  });

  it("T-MOB-S16 are linked from the hub with the flag", async () => {
    flags.devScreens = true;
    await renderRouter(routes);
    expect(screen.getByRole("button", { name: "Galeria" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Motor" })).toBeOnTheScreen();
  });
});
