"use client";

import { messages } from "@miolos/play/i18n";
import {
  gameRows,
  generalRows,
  type SettingRow,
} from "@miolos/play/settings/game-settings";
import { useSettings, type SettingsGame } from "@miolos/play/settings/settings";
import { useId } from "react";

import choiceStyles from "../components/choice.module.css";
import { Switch } from "../components/switch";
import switchStyles from "../components/switch.module.css";
import styles from "./game-settings.module.css";

const copy = messages.settings.games;

type SettingCopy = SettingRow["text"];

function SettingText({
  id,
  text,
}: {
  readonly id: string;
  readonly text: SettingCopy;
}) {
  return (
    <span className={switchStyles.switchText}>
      <span id={`${id}-label`}>{text.label}</span>
      <span id={`${id}-hint`} className={switchStyles.switchHint}>
        {text.hint}
      </span>
    </span>
  );
}

export function SettingSwitch({
  text,
  checked,
  onChange,
}: {
  readonly text: SettingCopy;
  readonly checked: boolean;
  readonly onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className={switchStyles.switchRow}>
      <SettingText id={id} text={text} />
      <Switch
        labelledBy={`${id}-label`}
        describedBy={`${id}-hint`}
        checked={checked}
        onToggle={onChange}
      >
        {checked ? copy.on : copy.off}
      </Switch>
    </div>
  );
}

function SettingChoice({
  text,
  options,
  value,
  stacked,
  set,
}: Extract<SettingRow, { kind: "choice" }>) {
  const id = useId();
  return (
    <div
      className={
        stacked
          ? `${switchStyles.switchRow} ${choiceStyles.stacked}`
          : switchStyles.switchRow
      }
    >
      <SettingText id={id} text={text} />
      <div
        role="radiogroup"
        className={choiceStyles.choices}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
      >
        {options.map((option) => (
          <label key={option.value} className={choiceStyles.choice}>
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => {
                set(option.value);
              }}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

function SettingRows({ rows }: { readonly rows: readonly SettingRow[] }) {
  return rows.map((row) =>
    row.kind === "switch" ? (
      <SettingSwitch
        key={row.key}
        text={row.text}
        checked={row.checked}
        onChange={row.set}
      />
    ) : (
      <SettingChoice {...row} key={row.key} />
    ),
  );
}

function legendClass(hidden: boolean): string | undefined {
  return hidden ? styles.legendHidden : styles.legend;
}

export function GeneralSettings({
  games,
  clock,
  hideLegend = false,
}: {
  readonly games: readonly SettingsGame[];
  readonly clock: boolean;
  readonly hideLegend?: boolean;
}) {
  const settings = useSettings();
  return (
    <fieldset className={styles.group}>
      <legend className={legendClass(hideLegend)}>{copy.general}</legend>
      <SettingRows rows={generalRows(settings, games, clock)} />
    </fieldset>
  );
}

export function GameGroup({
  game,
  hideLegend = false,
}: {
  readonly game: SettingsGame;
  readonly hideLegend?: boolean;
}) {
  const settings = useSettings();
  return (
    <fieldset className={styles.group}>
      <legend className={legendClass(hideLegend)}>
        {messages.games[game].name}
      </legend>
      <SettingRows rows={gameRows(settings, game)} />
    </fieldset>
  );
}

export function GameSettings({
  games,
  clock,
}: {
  readonly games: readonly SettingsGame[];
  readonly clock: boolean;
}) {
  return (
    <div className={styles.groups}>
      <GeneralSettings games={games} clock={clock} />
      {games.map((game) => (
        <GameGroup key={game} game={game} />
      ))}
    </div>
  );
}
