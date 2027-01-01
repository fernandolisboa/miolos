import { messages } from "@miolos/play/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountSection } from "../app/ajustes/account-section";
import { GoogleSection } from "../app/ajustes/google-section";
import { SyncToggle } from "../app/ajustes/sync-toggle";

const account = vi.hoisted(() => ({
  detach: vi.fn(),
  state: vi.fn(),
  google: vi.fn(),
  unlink: vi.fn(),
}));

vi.mock("@miolos/play/account/account-client", () => ({
  fetchAccountState: account.state,
  fetchGoogleState: account.google,
  detachAccountEmail: account.detach,
  setReminderConsent: vi.fn(),
}));
vi.mock("../src/account/google-client", () => ({
  unlinkGoogle: account.unlink,
  googleStartUrl: () => undefined,
}));
vi.mock("@miolos/play/session/bootstrap", () => ({
  ensureSession: () => Promise.resolve(),
}));

const { label } = messages.settings.games.sync;
const row = () => screen.queryByRole("switch", { name: label });

async function renderRow(): Promise<void> {
  render(<SyncToggle />);
  await act(async () => {});
}

beforeEach(() => {
  window.localStorage.clear();
  account.state.mockResolvedValue({ email: null, reminderConsent: false });
  account.google.mockResolvedValue("unlinked");
});

describe("the sync row is only for who has an account (T-WEB-S2543)", () => {
  it("is left out with no e-mail and no Google", async () => {
    await renderRow();
    expect(row()).toBeNull();
  });

  it("is left out when neither read answers", async () => {
    account.state.mockResolvedValue(undefined);
    account.google.mockResolvedValue(undefined);
    await renderRow();
    expect(row()).toBeNull();
  });

  it("is there with an attached e-mail", async () => {
    account.state.mockResolvedValue({
      email: "a@b.co",
      reminderConsent: false,
    });
    await renderRow();
    expect(row()).not.toBeNull();
  });

  it("is there with a linked Google account and no e-mail", async () => {
    account.google.mockResolvedValue("linked");
    await renderRow();
    expect(row()).not.toBeNull();
  });
});

describe("a sync left on can always be turned off (T-WEB-S2544)", () => {
  it("shows the switch without an account, and drops it once off", async () => {
    window.localStorage.setItem(
      "miolos-settings-sync",
      JSON.stringify({ on: true, pending: false }),
    );
    await renderRow();
    const toggle = row();
    expect(toggle).toHaveAttribute("aria-checked", "true");

    fireEvent.click(toggle!);
    expect(row()).toBeNull();
  });
});

describe("removing the e-mail on the page takes the row with it (T-WEB-S2547)", () => {
  it("reads the account again", async () => {
    account.state.mockResolvedValue({
      email: "a@b.co",
      reminderConsent: false,
    });
    account.detach.mockImplementation(() => {
      account.state.mockResolvedValue({ email: null, reminderConsent: false });
      return Promise.resolve(true);
    });
    render(<AccountSection />);
    await renderRow();
    expect(row()).not.toBeNull();

    const { detach } = messages.settings.account;
    fireEvent.click(screen.getByRole("button", { name: detach.start }));
    fireEvent.click(screen.getByRole("button", { name: detach.confirm }));
    await act(async () => {});
    expect(row()).toBeNull();
  });
});

describe("unlinking Google on the page takes the row with it (T-WEB-S2548)", () => {
  it("reads the account again", async () => {
    account.google.mockResolvedValue("linked");
    account.unlink.mockImplementation(() => {
      account.google.mockResolvedValue("unlinked");
      return Promise.resolve(true);
    });
    render(<GoogleSection />);
    await renderRow();
    expect(row()).not.toBeNull();

    const { unlink } = messages.settings.google;
    fireEvent.click(screen.getByRole("button", { name: unlink.start }));
    fireEvent.click(screen.getByRole("button", { name: unlink.confirm }));
    await act(async () => {});
    expect(row()).toBeNull();
  });
});
