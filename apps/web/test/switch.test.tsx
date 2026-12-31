import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Switch } from "../src/components/switch";
import switchStyles from "../src/components/switch.module.css";
import { bodyOf, decl, stylesheet } from "./css-source";

function renderSwitch(props: { checked: boolean; disabled?: boolean }) {
  const onToggle = vi.fn();
  render(
    <>
      <span id="switch-label">Lembrete</span>
      <span id="switch-hint">Avisa quando a sequência corre risco.</span>
      <Switch
        labelledBy="switch-label"
        describedBy="switch-hint"
        onToggle={onToggle}
        {...props}
      >
        {props.checked ? "Ligado" : "Desligado"}
      </Switch>
    </>,
  );
  return { onToggle, button: screen.getByRole("switch") };
}

describe("the shared Switch (T-WEB-S1080)", () => {
  it("is a button named and described by its ids, with type button", () => {
    const { button } = renderSwitch({ checked: false });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAccessibleName("Lembrete");
    expect(button).toHaveAccessibleDescription(
      "Avisa quando a sequência corre risco.",
    );
    expect(button.classList.contains(String(switchStyles.switch))).toBe(true);
  });

  it.each([false, true])(
    "checked=%s is aria-checked and shows its children, and a tap asks for the other state",
    (checked) => {
      const { onToggle, button } = renderSwitch({ checked });
      expect(button).toHaveAttribute("aria-checked", String(checked));
      expect(button.querySelector("[data-text]")).toHaveAttribute(
        "data-text",
        checked ? "Ligado" : "Desligado",
      );

      fireEvent.click(button);
      expect(onToggle).toHaveBeenCalledExactlyOnceWith(!checked);
    },
  );

  it("disabled, it is announced as such and a tap does nothing", () => {
    const { onToggle, button } = renderSwitch({
      checked: true,
      disabled: true,
    });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onToggle).not.toHaveBeenCalled();
  });
});

describe("the switch's states are drawn without colour (T-WEB-S2545)", () => {
  const sheet = stylesheet("src/components/switch.module.css");
  const rule = (selector: string, property: string) =>
    decl(bodyOf(sheet, selector), property);

  it("moves the knob when on, and unfills and dashes a disabled track", () => {
    expect(rule('.switch[aria-checked="true"] .knob', "transform")).toBe(
      "translateX(20px)",
    );
    expect(rule(".switch:disabled .track", "border-style")).toBe("dashed");
    expect(rule(".switch:disabled .track", "box-shadow")).toBe("none");
    expect(rule(".switch:disabled .track", "background")).toBe(
      "var(--paper-card)",
    );
  });
});

describe("/admin's buttons are not switches (T-WEB-S2546)", () => {
  it("draws its own bordered button, with a disabled look", () => {
    const sheet = stylesheet("app/admin/admin.module.css");
    expect(bodyOf(sheet, ".save")).not.toContain("composes");
    expect(decl(bodyOf(sheet, ".save"), "border")).toBe(
      "1.5px solid var(--ink)",
    );
    expect(decl(bodyOf(sheet, ".save:disabled"), "opacity")).toBe("0.6");
  });
});
