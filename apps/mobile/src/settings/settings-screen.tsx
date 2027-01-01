import { useAccountVersion } from "@miolos/play/account/account-changes";
import { useHasAccount } from "@miolos/play/account/use-has-account";
import { useTelemetrySending } from "@miolos/play/account/use-telemetry-sending";
import { messages, routes } from "@miolos/play/i18n";
import { turnSyncOff, turnSyncOn } from "@miolos/play/settings/account-sync";
import { gameRows, generalRows } from "@miolos/play/settings/game-settings";
import {
  settingsGames,
  useSettings,
  type SettingsGame,
} from "@miolos/play/settings/settings";
import { useSyncState } from "@miolos/play/settings/sync-state";
import { accentKey } from "@miolos/ui/accents";
import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { DeleteAccount } from "../account/delete-account";
import { EmailCard } from "../account/email-card";
import { copy } from "../copy";
import { useAccountCount } from "../platform/session";
import { feel } from "../play/haptics";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { PageFrame } from "../ui/page-frame";
import { Line } from "../ui/line";
import { Raised } from "../ui/raised";
import { SwitchRow } from "../ui/switch-row";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import {
  chooseHaptics,
  chooseTheme,
  readHaptics,
  readThemeChoice,
} from "./device-choices";
import { Card } from "./card";
import { RadioOption } from "./radio-option";
import { SettingRows } from "./setting-rows";
import { Text } from "../ui/text";

const words = messages.settings;
const THEMES = ["system", "light", "dark"] as const;
const GAMES = settingsGames();
type Tab = "general" | SettingsGame;
const TABS: readonly Tab[] = ["general", ...GAMES];

export function SettingsScreen() {
  const account = useAccountCount();

  return (
    <PageFrame title={words.title} lead={words.lead}>
      <View style={{ marginTop: spacing[6], gap: spacing[6] }}>
        <EmailCard />
        <ThemeCard />
        <HapticsCard />
        <GamesCard />
        <TelemetryCard key={account} />
      </View>
      <DeleteAccount />
    </PageFrame>
  );
}

function ThemeCard() {
  const [choice, setChoice] = useState(readThemeChoice);

  return (
    <Card heading={words.theme.heading}>
      <Line>{words.theme.legend}</Line>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={words.theme.legend}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: spacing[2],
          marginTop: spacing[3],
        }}
      >
        {THEMES.map((option) => (
          <RadioOption
            key={option}
            label={words.theme[option]}
            checked={choice === option}
            onPress={() => {
              chooseTheme(option);
              setChoice(option);
            }}
          />
        ))}
      </View>
    </Card>
  );
}

function HapticsCard() {
  const [on, setOn] = useState(readHaptics);

  return (
    <Card heading={copy.settings.haptics.heading}>
      <SettingRows
        rows={[
          {
            key: "haptics",
            kind: "switch",
            text: copy.settings.haptics,
            checked: on,
            set: (next) => {
              chooseHaptics(next);
              setOn(next);
              if (next) {
                feel("tick");
              }
            },
          },
        ]}
      />
    </Card>
  );
}

function GamesCard() {
  const account = `${useAccountCount()} ${useAccountVersion()}`;
  const settings = useSettings();
  const [active, setActive] = useState<Tab>("general");

  return (
    <Card heading={words.games.heading}>
      <Line>{words.games.lead}</Line>
      <SyncRow key={account} />
      <View
        accessibilityRole="tablist"
        accessibilityLabel={words.games.tabs.label}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: spacing[2],
          marginTop: spacing[2],
        }}
      >
        {TABS.map((tab) => (
          <GameTab
            key={tab}
            tab={tab}
            selected={tab === active}
            onPress={() => {
              setActive(tab);
            }}
          />
        ))}
      </View>
      <SettingRows
        rows={
          active === "general"
            ? generalRows(settings, GAMES, true)
            : gameRows(settings, active)
        }
      />
    </Card>
  );
}

function SyncRow() {
  const { on } = useSyncState();
  const hasAccount = useHasAccount();

  // A switch left on stays reachable, so it can always be turned off.
  if (!on && !hasAccount) {
    return null;
  }

  return (
    <SettingRows
      rows={[
        {
          key: "sync",
          kind: "switch",
          text: words.games.sync,
          checked: on,
          set: (next) => {
            if (next) {
              void turnSyncOn();
            } else {
              turnSyncOff();
            }
          },
        },
      ]}
    />
  );
}

function GameTab({
  tab,
  selected,
  onPress,
}: {
  readonly tab: Tab;
  readonly selected: boolean;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();
  const general = tab === "general";
  const accent = general ? palette.ink2 : palette[accentKey[tab]];
  const label = general ? words.games.tabs.general : messages.games[tab].name;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
    >
      <Raised
        offset={selected ? shadows.sm : 0}
        shadowColor={alpha(general ? palette.ink : accent, 0.3)}
        faceStyle={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[2],
          minHeight: touchTargetMin,
          paddingVertical: spacing[2],
          paddingLeft: spacing[3],
          paddingRight: spacing[4],
          backgroundColor: selected ? palette.paperCard : palette.paperDesk,
          borderWidth: 1,
          borderColor: selected ? palette.ink : palette.line,
        }}
      >
        <View
          aria-hidden
          style={{
            width: 12,
            height: 5,
            borderRadius: radii.tape,
            backgroundColor: accent,
            transform: [{ rotate: "-8deg" }],
          }}
        />
        <Text style={[type.button, { color: palette.ink }]}>{label}</Text>
      </Raised>
    </Pressable>
  );
}

function TelemetryCard() {
  const { sending, busy, failed, toggle } = useTelemetrySending();
  const { telemetry } = words;
  useAnnouncement(failed ? telemetry.error : null);

  return (
    <Card heading={telemetry.heading}>
      <Line>{telemetry.lead}</Line>
      {sending === undefined ? null : sending === null ? (
        <Line quiet>{telemetry.unavailable}</Line>
      ) : (
        <SwitchRow
          text={telemetry.toggle}
          checked={sending}
          disabled={busy}
          label={busy ? telemetry.busy : sending ? telemetry.on : telemetry.off}
          onToggle={(next) => {
            void toggle(next);
          }}
        />
      )}
      {failed ? <Line quiet>{telemetry.error}</Line> : null}
      <View style={{ marginTop: spacing[2] }}>
        <TextLink
          label={telemetry.privacyLink}
          onPress={() => {
            router.push(routes.privacy);
          }}
        />
      </View>
    </Card>
  );
}
