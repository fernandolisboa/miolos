"use client";

import {
  defaultRemoteConfig,
  remoteConfigField,
  remoteConfigKeySchema,
  type AdminStateResponse,
  type RemoteConfig,
  type RemoteConfigKey,
} from "@miolos/core";
import { useMountFetch } from "@miolos/play/api/use-mount-fetch";
import { messages, routes } from "@miolos/play/i18n";
import Link from "next/link";
import { useState, type ComponentProps } from "react";

import {
  fetchAdminState,
  saveRemoteConfigValue,
} from "../../src/admin/admin-client";
import {
  useAdminWrite,
  type AdminWriteProps,
} from "../../src/admin/use-admin-write";
import { Switch } from "../../src/components/switch";
import settings from "../ajustes/page.module.css";
import styles from "./admin.module.css";
import { AdminMembersCard } from "./admin-members-section";

const copy = messages.admin;

type KeyOf<Value> = {
  [K in RemoteConfigKey]: RemoteConfig[K] extends Value ? K : never;
}[RemoteConfigKey];
type SwitchKey = KeyOf<boolean>;
type NumberKey = KeyOf<number>;
type VersionKey = KeyOf<string>;

function isSwitchKey(key: RemoteConfigKey): key is SwitchKey {
  return typeof defaultRemoteConfig[key] === "boolean";
}

function isVersionKey(key: RemoteConfigKey): key is VersionKey {
  return typeof defaultRemoteConfig[key] === "string";
}

type ConfigRowProps<K extends RemoteConfigKey> = AdminWriteProps & {
  configKey: K;
  value: RemoteConfig[K];
};

function InputConfigRow<K extends NumberKey | VersionKey>({
  configKey,
  value,
  parse,
  range,
  input,
  ...writeProps
}: ConfigRowProps<K> & {
  parse: (shown: string) => RemoteConfig[K] | undefined;
  range: string;
  input: ComponentProps<"input">;
}) {
  const [draft, setDraft] = useState<string>();
  const { outcome, clearOutcome, write } = useAdminWrite(writeProps);
  const { busy } = writeProps;
  const shown = draft ?? String(value);
  const parsed = parse(shown);
  const id = `admin-${configKey}`;

  async function save(next: RemoteConfig[K]): Promise<void> {
    if (await write(() => saveRemoteConfigValue(configKey, next))) {
      setDraft(undefined);
    }
  }

  return (
    <div className={styles.row}>
      <label className={styles.label} htmlFor={id}>
        {copy.keys[configKey].label}
      </label>
      <p className={settings.note}>{copy.keys[configKey].hint}</p>
      <div className={styles.controls}>
        <input
          {...input}
          id={id}
          value={shown}
          disabled={busy}
          onChange={(event) => {
            setDraft(event.target.value);
            clearOutcome();
          }}
        />
        <span className={styles.range}>{range}</span>
        <button
          type="button"
          className={styles.save}
          aria-label={copy.config.saveAria(copy.keys[configKey].label)}
          disabled={busy || parsed === undefined || parsed === value}
          onClick={() => {
            if (parsed !== undefined) {
              void save(parsed);
            }
          }}
        >
          {copy.config.save}
        </button>
      </div>
      {outcome && (
        <p className={settings.note} role="status">
          {copy.config[outcome]}
        </p>
      )}
    </div>
  );
}

function NumberConfigRow(props: ConfigRowProps<NumberKey>) {
  const field = remoteConfigField(props.configKey);
  const min = field.minValue ?? undefined;
  const max = field.maxValue ?? undefined;
  return (
    <InputConfigRow
      {...props}
      parse={(shown) =>
        field.safeParse(shown === "" ? Number.NaN : Number(shown)).data
      }
      range={copy.config.range(min, max, defaultRemoteConfig[props.configKey])}
      input={{
        className: styles.input,
        type: "number",
        inputMode: "numeric",
        min,
        max,
        step: 1,
      }}
    />
  );
}

function VersionConfigRow(props: ConfigRowProps<VersionKey>) {
  const field = remoteConfigField(props.configKey);
  return (
    <InputConfigRow
      {...props}
      parse={(shown) => field.safeParse(shown.trim()).data}
      range={copy.config.versionRange(defaultRemoteConfig[props.configKey])}
      input={{
        className: styles.control,
        type: "text",
        autoComplete: "off",
        size: 10,
      }}
    />
  );
}

function SwitchConfigRow({
  configKey,
  value,
  ...writeProps
}: ConfigRowProps<SwitchKey>) {
  const { outcome, write } = useAdminWrite(writeProps);
  const id = `admin-${configKey}`;

  return (
    <div className={styles.row}>
      <span id={`${id}-label`} className={styles.label}>
        {copy.keys[configKey].label}
      </span>
      <p id={`${id}-hint`} className={settings.note}>
        {copy.keys[configKey].hint}
      </p>
      <div className={styles.controls}>
        <Switch
          labelledBy={`${id}-label`}
          describedBy={`${id}-hint`}
          checked={value}
          disabled={writeProps.busy}
          onToggle={(next) => {
            void write(() => saveRemoteConfigValue(configKey, next));
          }}
        >
          {value ? copy.config.on : copy.config.off}
        </Switch>
        <span className={styles.range}>
          {copy.config.switchDefault(defaultRemoteConfig[configKey])}
        </span>
      </div>
      {outcome && (
        <p className={settings.note} role="status">
          {copy.config[outcome]}
        </p>
      )}
    </div>
  );
}

function ConfigRow({
  configKey,
  config,
  ...writeProps
}: AdminWriteProps & { configKey: RemoteConfigKey; config: RemoteConfig }) {
  if (isSwitchKey(configKey)) {
    return (
      <SwitchConfigRow
        configKey={configKey}
        value={config[configKey]}
        {...writeProps}
      />
    );
  }
  if (isVersionKey(configKey)) {
    return (
      <VersionConfigRow
        configKey={configKey}
        value={config[configKey]}
        {...writeProps}
      />
    );
  }
  return (
    <NumberConfigRow
      configKey={configKey}
      value={config[configKey]}
      {...writeProps}
    />
  );
}

function NotAdmin({ email }: { email: string | null }) {
  return (
    <>
      <p className={settings.body}>{copy.config.notAdmin}</p>
      {email === null ? (
        <>
          <p className={settings.note}>{copy.config.noEmail}</p>
          <Link className={settings.textLink} href={routes.settings}>
            {messages.settings.title}
          </Link>
        </>
      ) : (
        <p className={settings.note}>
          {copy.config.emailLabel} <code className={styles.email}>{email}</code>
        </p>
      )}
    </>
  );
}

function ConfigBody({
  state,
  ...writeProps
}: AdminWriteProps & { state: AdminStateResponse | null | undefined }) {
  if (state === undefined) {
    return null;
  }
  if (state === null) {
    return <p className={settings.body}>{copy.config.unavailable}</p>;
  }
  if (state.role === "none") {
    return <NotAdmin email={state.email} />;
  }
  return (
    <>
      {remoteConfigKeySchema.options.map((key) => (
        <ConfigRow
          key={key}
          configKey={key}
          config={state.config}
          {...writeProps}
        />
      ))}
    </>
  );
}

export function AdminConfigSection() {
  const fetched = useMountFetch(fetchAdminState);
  const [current, setCurrent] = useState<AdminStateResponse>();
  const [saving, setSaving] = useState(false);
  const state = current ?? fetched;
  const writeProps = { busy: saving, setBusy: setSaving, onSaved: setCurrent };

  return (
    <>
      <section className={settings.card} aria-labelledby="admin-config-heading">
        <h2 id="admin-config-heading" className={settings.heading}>
          {copy.config.heading}
        </h2>
        <ConfigBody state={state} {...writeProps} />
      </section>
      {state?.role === "superuser" && (
        <AdminMembersCard members={state.members} {...writeProps} />
      )}
    </>
  );
}
