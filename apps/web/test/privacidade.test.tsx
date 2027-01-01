import type { AccountDeletion } from "@miolos/play/account/delete-account";
import { messages } from "@miolos/play/i18n";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DeleteAccount } from "../app/privacidade/delete-account";
import PrivacyPage from "../app/privacidade/page";

const deleteAccountMock = vi.hoisted(() =>
  vi.fn<() => Promise<AccountDeletion>>(),
);
vi.mock("@miolos/play/account/delete-account", () => ({
  deleteAccount: deleteAccountMock,
}));

beforeEach(() => {
  deleteAccountMock.mockClear();
  deleteAccountMock.mockResolvedValue("deleted");
});

describe("the privacy policy page (T-WEB-S141)", () => {
  it("renders statically with its marker, the contact address, and BOTH deletion paths — matching what D13 actually ships", () => {
    const markup = renderToStaticMarkup(<PrivacyPage />);

    expect(markup).toContain('data-page="privacidade"');
    expect(markup).toContain(messages.privacy.title);

    expect(messages.privacy.deletion.contactEmail).toBe("miolos@filx.app");
    expect(markup).toContain(messages.privacy.deletion.contactEmail);
    expect(markup).toContain(
      `mailto:${messages.privacy.deletion.contactEmail}`,
    );

    expect(markup).toContain(messages.privacy.deletion.selfService);
    expect(markup).toContain(messages.privacy.deletion.recentRequest);
    expect(markup).toContain(messages.deleteAccount.heading);

    expect(markup).toContain(messages.privacy.consents.body);
    expect(markup).toContain(messages.privacy.why.reminder);
    expect(markup).toContain(messages.privacy.noPassword.body);
    expect(markup).toContain(messages.privacy.collected.telemetry);

    expect(messages.privacy.collected.telemetry).toContain("PostHog");
    expect(messages.privacy.collected.telemetry).toContain("fora do Brasil");
    expect(messages.privacy.collected.telemetry).toContain(
      messages.privacy.deletion.contactEmail,
    );

    expect(messages.privacy.collected.telemetry).toContain(
      "Não gravamos a sua tela",
    );

    expect(markup).toContain(messages.privacy.collected.medals);

    expect(markup).toContain(messages.privacy.collected.push);

    expect(markup).toContain(messages.privacy.controller.body);
    expect(messages.privacy.controller.body).toContain(
      "FILX Tecnologia Ltda. (CNPJ 42.352.077/0001-70)",
    );
    expect(markup).toContain(messages.privacy.controller.channelLead);
    expect(markup).toContain(messages.privacy.controller.vendors);
  });
});

describe("the deletion island (T-WEB-S142)", () => {
  it("is a two-step confirm: the client is called only after the explicit second step, then the terminal state stands", async () => {
    render(<DeleteAccount />);

    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    );
    expect(screen.getByText(messages.deleteAccount.confirmTitle)).toBeVisible();
    expect(deleteAccountMock).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.confirm }),
    );
    await waitFor(() => {
      expect(deleteAccountMock).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText(messages.deleteAccount.done)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: messages.deleteAccount.start }),
    ).toBeNull();
  });

  it("cancel returns to rest without calling the client, and a failure shows the error with a retry", async () => {
    render(<DeleteAccount />);
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.cancel }),
    );
    expect(deleteAccountMock).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    ).toBeVisible();

    deleteAccountMock.mockResolvedValue("failed");
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.confirm }),
    );
    expect(await screen.findByText(messages.deleteAccount.error)).toBeVisible();
  });
});

it("T-WEB-S2372: a session that already ended is an error on the site, never a deletion", async () => {
  deleteAccountMock.mockResolvedValue("gone");
  render(<DeleteAccount />);
  fireEvent.click(
    screen.getByRole("button", { name: messages.deleteAccount.start }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: messages.deleteAccount.confirm }),
  );
  expect(await screen.findByText(messages.deleteAccount.error)).toBeVisible();
  expect(screen.queryByText(messages.deleteAccount.done)).toBeNull();
});

describe("a deleted account takes this device's sync flag with it (T-WEB-S1032)", () => {
  it("clears miolos-settings-sync and the hub's server mirror only once the deletion succeeded, so the fresh anonymous account inherits neither", async () => {
    window.localStorage.setItem(
      "miolos-settings-sync",
      JSON.stringify({ on: true, pending: true }),
    );
    window.localStorage.setItem(
      "miolos:hub-server-done",
      JSON.stringify({ date: "2026-07-31", games: ["termo"] }),
    );
    deleteAccountMock.mockResolvedValue("failed");
    render(<DeleteAccount />);
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.start }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.deleteAccount.confirm }),
    );
    await waitFor(() => {
      expect(deleteAccountMock).toHaveBeenCalledTimes(1);
    });
    expect(window.localStorage.getItem("miolos-settings-sync")).not.toBeNull();
    expect(
      window.localStorage.getItem("miolos:hub-server-done"),
    ).not.toBeNull();

    deleteAccountMock.mockResolvedValue("deleted");
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.deleteAccount.confirm,
      }),
    );
    expect(await screen.findByText(messages.deleteAccount.done)).toBeVisible();
    expect(window.localStorage.getItem("miolos-settings-sync")).toBeNull();
    expect(window.localStorage.getItem("miolos:hub-server-done")).toBeNull();
    expect(messages.privacy.collected.gameSettings).toContain(
      messages.settings.games.sync.label,
    );
  });
});

describe("the privacy page leaves no collected item out (T-WEB-S2380)", () => {
  it("shows every string under what is collected and why, the app's key right after the account", () => {
    const { container } = render(<PrivacyPage />);
    const { collected, why } = messages.privacy;

    for (const text of [...Object.values(collected), ...Object.values(why)]) {
      expect(container.textContent).toContain(text);
    }
    const items = [...container.querySelectorAll("li")].map(
      (item) => item.textContent,
    );
    expect(items[items.indexOf(collected.account) + 1]).toBe(collected.appKey);
  });
});
