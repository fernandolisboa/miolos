import { useTelemetrySending } from "@miolos/play/account/use-telemetry-sending";
import { messages, routes } from "@miolos/play/i18n";
import { turnSyncOff } from "@miolos/play/settings/account-sync";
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
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";

import { DeleteAccount } from "../account/delete-account";
import { copy } from "../copy";
import { useAccountCount } from "../platform/session";
import { feel } from "../play/haptics";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { PageFrame } from "../ui/page-frame";
import { Raised } from "../ui/raised";
import { SectionHeading } from "../ui/section-heading";
import { Switch } from "../ui/switch";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import {
  chooseHaptics,
  chooseTheme,
  readHaptics,
  readThemeChoice,
} from "./device-choices";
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
        <ThemeCard />
        <HapticsCard />
        <GamesCard />
        <TelemetryCard key={account} />
      </View>
      <DeleteAccount />
    </PageFrame>
  );
}

function Card({
  heading,
  children,
}: {
  readonly heading: string;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Raised
      offset={shadows.sm}
      shadowColor={alpha(palette.ink, 0.12)}
      faceStyle={{
        paddingTop: spacing[4],
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[5],
        backgroundColor: palette.paperCard,
        borderWidth: 1,
        borderColor: palette.line,
      }}
    >
      <SectionHeading>{heading}</SectionHeading>
      {children}
    </Raised>
  );
}

function Line({
  children,
  quiet = false,
}: {
  readonly children: string;
  readonly quiet?: boolean;
}) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.body,
        {
          marginTop: spacing[3],
          lineHeight: 22,
          color: quiet ? palette.ink2 : palette.ink,
        },
      ]}
    >
      {children}
    </Text>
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
  const { on } = useSyncState();
  const settings = useSettings();
  const [active, setActive] = useState<Tab>("general");

  return (
    <Card heading={words.games.heading}>
      <Line>{words.games.lead}</Line>
      {/* Until the app can attach an account (#490), only a switch left on shows. */}
      {on ? (
        <SettingRows
          rows={[
            {
              key: "sync",
              kind: "switch",
              text: words.games.sync,
              checked: on,
              set: turnSyncOff,
            },
          ]}
        />
      ) : null}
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
  const { palette } = useTheme();
  const { sending, busy, failed, toggle } = useTelemetrySending();
  const { telemetry } = words;
  useAnnouncement(failed ? telemetry.error : null);

  return (
    <Card heading={telemetry.heading}>
      <Line>{telemetry.lead}</Line>
      {sending === undefined ? null : sending === null ? (
        <Line quiet>{telemetry.unavailable}</Line>
      ) : (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing[4],
            marginTop: spacing[4],
          }}
        >
          <Text
            style={[
              type.body,
              {
                flexShrink: 1,
                fontSize: 15,
                lineHeight: 21,
                color: palette.ink,
              },
            ]}
          >
            {telemetry.toggle}
          </Text>
          <Switch
            checked={sending}
            disabled={busy}
            label={
              busy ? telemetry.busy : sending ? telemetry.on : telemetry.off
            }
            accessibilityLabel={telemetry.toggle}
            onToggle={(next) => {
              void toggle(next);
            }}
          />
        </View>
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
