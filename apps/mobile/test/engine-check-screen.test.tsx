import { render, screen } from "@testing-library/react-native";

import { EngineCheckScreen } from "../src/dev/engine-check-screen";

jest.mock("@miolos/games/golden", () => ({
  goldenChecks: [
    { name: "good", expected: "a", run: () => "a" },
    { name: "bad", expected: "a", run: () => "b" },
  ],
}));

jest.mock("../src/dev/worker-probe", () => ({ WorkerProbe: () => null }));
jest.mock("../src/dev/intl-checks", () => ({ intlChecks: [] }));

jest.setTimeout(60_000);

describe("engine check screen", () => {
  it("T-MOB-S14 names the failure first and withholds the pass mark", async () => {
    await render(<EngineCheckScreen />);
    expect(await screen.findByTestId("engine-result")).toHaveTextContent(
      "Motor: 1 de 2 ok",
    );
    expect(screen.getByText("a / b")).toBeOnTheScreen();
    const [first, second] = screen.getAllByText(/ · \d+ ms$/);
    expect(first).toHaveTextContent(/· bad ·/);
    expect(second).toHaveTextContent(/· good ·/);
    expect(screen.queryByTestId("engine-passed")).toBeNull();
  });
});
