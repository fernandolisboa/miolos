import { useSizeForm } from "@miolos/play/free-play/use-size-form";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const form = (onPlay = vi.fn()) =>
  renderHook(() => useSizeForm({ rows: 9, columns: 9, mines: 10 }, onPlay))
    .result;

describe("the custom size form outside any screen (T-PLAY-S1245)", () => {
  it("clamps on submit, shows the clamped values and plays them", () => {
    const onPlay = vi.fn();
    const result = form(onPlay);

    act(() => {
      result.current.fields[0]?.set("100");
      result.current.fields[1]?.set("3");
      result.current.fields[2]?.set("9999");
    });
    act(() => {
      result.current.submit();
    });

    expect(onPlay).toHaveBeenCalledWith({ rows: 24, columns: 9, mines: 184 });
    expect(result.current.fields.map((field) => field.value)).toEqual([
      "24",
      "9",
      "184",
    ]);
  });

  it("(T-PLAY-S1246) moves the mines' maximum with the rows and columns typed", () => {
    const result = form();
    const mines = () => result.current.fields[2];
    expect(mines()).toMatchObject({ key: "mines", max: 64, range: "10 a 64" });

    act(() => {
      result.current.fields[0]?.set("16");
      result.current.fields[1]?.set("30");
    });

    expect(mines()).toMatchObject({ max: 435, range: "10 a 435" });
  });
});
