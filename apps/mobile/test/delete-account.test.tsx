import { messages } from "@miolos/play/i18n";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { copy } from "../src/copy";
import { DeleteAccount } from "../src/account/delete-account";
import { deleteAccountHere } from "../src/account/end-account";

jest.mock("../src/account/end-account", () => ({
  deleteAccountHere: jest.fn(),
}));

const words = messages.deleteAccount;
const said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
const ends = jest.mocked(deleteAccountHere);
type End = Awaited<ReturnType<typeof deleteAccountHere>>;

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => fireEvent.press(button(name));
const ask = async () => {
  await render(<DeleteAccount />);
  await press(words.start);
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("deleting the account", () => {
  it("T-MOB-S1490 asks before it deletes, and Cancelar deletes nothing", async () => {
    await render(<DeleteAccount />);
    expect(
      screen.getByRole("header", { name: words.heading }),
    ).toBeOnTheScreen();
    expect(screen.getByText(words.explain)).toBeOnTheScreen();
    expect(screen.queryByText(words.confirmTitle)).toBeNull();

    await press(words.start);
    expect(screen.getByText(words.confirmTitle)).toBeOnTheScreen();
    expect(screen.getByText(words.confirmBody)).toBeOnTheScreen();
    await press(words.cancel);

    expect(screen.queryByText(words.confirmTitle)).toBeNull();
    expect(button(words.start)).toBeOnTheScreen();
    expect(ends).not.toHaveBeenCalled();
  });

  it("T-MOB-S1491 takes no second press while it deletes, then says it is done", async () => {
    let settle: (end: End) => void = () => {};
    ends.mockReturnValue(
      new Promise((resolve) => {
        settle = resolve;
      }),
    );
    await ask();
    await press(words.confirm);

    expect(button(words.busy)).toBeDisabled();
    expect(button(words.cancel)).toBeDisabled();
    await press(words.busy);
    await press(words.cancel);
    expect(ends).toHaveBeenCalledTimes(1);
    expect(screen.getByText(words.confirmTitle)).toBeOnTheScreen();

    await act(() => {
      settle("deleted");
    });
    expect(screen.getByText(words.done)).toBeOnTheScreen();
    expect(screen.getByText(words.doneNote)).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();
    expect(said).toHaveBeenCalledWith(`${words.done} ${words.doneNote}`);
  });

  it("T-MOB-S1492 does not claim a deletion when the account was no longer open", async () => {
    ends.mockResolvedValue("gone");
    await ask();
    await press(words.confirm);

    expect(screen.getByText(copy.deleteAccount.gone)).toBeOnTheScreen();
    expect(screen.queryByText(words.done)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(said).toHaveBeenCalledWith(copy.deleteAccount.gone);
  });

  it("T-MOB-S1493 says it failed and offers to try again", async () => {
    ends.mockResolvedValueOnce("failed").mockResolvedValueOnce("deleted");
    await ask();
    await press(words.confirm);

    expect(screen.getByText(words.error)).toBeOnTheScreen();
    expect(said).toHaveBeenCalledWith(words.error);
    await press(words.confirm);
    expect(screen.getByText(words.done)).toBeOnTheScreen();
    expect(ends).toHaveBeenCalledTimes(2);
  });
});
