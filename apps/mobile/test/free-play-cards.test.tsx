import { levelChoice } from "@miolos/play/free-play/choice";
import { messages } from "@miolos/play/i18n";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { FreePlayErrorCard } from "../src/free-play/error-card";
import { FreePlaySolvedCard } from "../src/free-play/solved-card";

jest.setTimeout(60_000);

describe("free play cards", () => {
  it("T-MOB-S279 the solved card names the mode, game and level", async () => {
    const onAgain = jest.fn();
    await render(
      <FreePlaySolvedCard
        game="binairo"
        choices={[levelChoice("medio", () => undefined)]}
        onAgain={onAgain}
      />,
    );
    expect(screen.getByText("Resolvido!")).toBeOnTheScreen();
    expect(screen.getByText("Modo livre · Binairo · Médio")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", {
        name: messages.freePlay.solved.again.binairo,
      }),
    );
    expect(onAgain).toHaveBeenCalledTimes(1);
    await fireEvent.press(
      screen.getByRole("link", { name: messages.freePlay.backToIndexAria }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/modo-livre");
    await fireEvent.press(
      screen.getByRole("link", { name: messages.freePlay.solved.backHome }),
    );
    expect(router.dismissTo).toHaveBeenLastCalledWith("/");
  });

  it("T-MOB-S1000 a lost game's card says so and deals the next one", async () => {
    const onAgain = jest.fn();
    await render(
      <FreePlaySolvedCard
        game="minesweeper"
        choices={[]}
        lost
        onAgain={onAgain}
      />,
    );
    expect(
      screen.getByText(messages.freePlay.solved.lostStamp),
    ).toBeOnTheScreen();
    expect(screen.queryByText(messages.freePlay.solved.stamp)).toBeNull();
    expect(
      screen.getAllByTestId("dust", { includeHiddenElements: true }),
    ).toHaveLength(4);
    await fireEvent.press(
      screen.getByRole("button", {
        name: messages.freePlay.solved.again.minesweeper,
      }),
    );
    expect(onAgain).toHaveBeenCalledTimes(1);
  });

  it("T-MOB-S279a the error card retries", async () => {
    const onRetry = jest.fn();
    await render(<FreePlayErrorCard game="binairo" onRetry={onRetry} />);
    expect(screen.getByText(messages.freePlay.error.title)).toBeOnTheScreen();
    expect(screen.getByText(messages.freePlay.error.body)).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: messages.freePlay.error.retry }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
