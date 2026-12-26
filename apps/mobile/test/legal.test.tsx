import { messages, routes } from "@miolos/play/i18n";
import { light } from "@miolos/ui/tokens";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { Linking } from "react-native";

import Privacy from "../src/app/privacidade";
import Terms from "../src/app/termos";

jest.mock("../src/account/delete-account", () => {
  const { Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return { DeleteAccount: () => <Text testID="end">excluir conta</Text> };
});

const texts = () =>
  screen.container
    .queryAll(({ type }) => type === "Text")
    .map((text) =>
      text.children.filter((part) => typeof part === "string").join(""),
    );

let openURL: jest.SpyInstance;

beforeEach(() => {
  openURL = jest
    .spyOn(Linking, "openURL")
    .mockClear()
    .mockResolvedValue(undefined);
  jest.mocked(router.push).mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the privacy page", () => {
  it("T-MOB-S1461 lists everything collected and why, the app's key right after the account", async () => {
    await render(<Privacy />);
    const { collected, why } = messages.privacy;

    for (const text of [...Object.values(collected), ...Object.values(why)]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    const shown = texts();
    expect(shown[shown.indexOf(collected.account) + 1]).toBe(collected.appKey);
  });

  it("T-MOB-S1462 ends with the deletion section", async () => {
    await render(<Privacy />);
    expect(screen.getByTestId("end")).toBeOnTheScreen();
    expect(texts().at(-1)).toBe("excluir conta");
  });

  it("T-MOB-S1463 writes to the e-mail channel from either link", async () => {
    await render(<Privacy />);
    const mail = messages.privacy.deletion.contactEmail;
    const links = screen.getAllByRole("link", { name: mail });

    expect(links).toHaveLength(2);
    expect(links[0]).toHaveStyle({ textDecorationColor: light.ink2 });
    for (const link of links) {
      await fireEvent.press(link);
    }
    expect(openURL.mock.calls).toEqual([
      [`mailto:${mail}`],
      [`mailto:${mail}`],
    ]);
  });
});

describe("the terms page", () => {
  it("T-MOB-S1464 opens its own links in the app and the others outside", async () => {
    await render(<Terms />);
    const { account, content, contact } = messages.terms;

    await fireEvent.press(
      screen.getByRole("link", { name: account.privacyLinkLabel }),
    );
    expect(router.push).toHaveBeenCalledWith(routes.privacy);
    expect(openURL).not.toHaveBeenCalled();

    await fireEvent.press(
      screen.getByRole("link", { name: content.dictionaryLinkLabel }),
    );
    await fireEvent.press(screen.getByRole("link", { name: contact.email }));
    expect(openURL.mock.calls).toEqual([
      [content.dictionaryHref],
      [`mailto:${contact.email}`],
    ]);
  });

  it("T-MOB-S1465 shows every section under its heading, with no deletion", async () => {
    await render(<Terms />);
    const {
      free,
      account,
      acceptableUse,
      content,
      warranty,
      changes,
      contact,
    } = messages.terms;

    for (const section of [
      free,
      account,
      acceptableUse,
      content,
      warranty,
      changes,
      contact,
    ]) {
      expect(
        screen.getByRole("header", { name: section.heading }),
      ).toBeOnTheScreen();
    }
    expect(screen.getByText(messages.terms.intro)).toBeOnTheScreen();
    expect(screen.getByText(messages.terms.revision)).toBeOnTheScreen();
    expect(screen.queryByTestId("end")).toBeNull();
  });
});
