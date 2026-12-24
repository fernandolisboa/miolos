import { engineChecks, runCheck } from "../src/dev/engine-check";

jest.setTimeout(30_000);

describe("engine check", () => {
  it("T-MOB-S12 passes every check on Node", () => {
    const failed = engineChecks.map(runCheck).filter((result) => !result.ok);
    expect(failed).toEqual([]);
  });

  it("T-MOB-S13 reports a thrown check as a failure", () => {
    const result = runCheck({
      name: "boom",
      expected: "x",
      run: () => {
        throw new Error("no Intl");
      },
    });
    expect(result).toMatchObject({ ok: false, got: "Error: no Intl" });
  });
});
