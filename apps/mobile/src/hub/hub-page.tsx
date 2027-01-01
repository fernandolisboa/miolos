import {
  formatTitleDate,
  formatWeekday,
  messages,
  routes,
} from "@miolos/play/i18n";
import { adSlotPlacements } from "@miolos/ui";
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";

import { copy } from "../copy";
import { flags } from "../dev/flags";
import { useTheme } from "../theme";
import { BrandMark } from "../ui/brand-mark";
import { Desk } from "../ui/desk";
import { PaperLink } from "../ui/paper-link";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";
import { ArchiveMark } from "./archive-mark";
import { FreePlayMark } from "./free-play-mark";
import { HubMenu } from "./hub-menu";
import { StreakStamp } from "./streak-stamp";
import { Text, useTextFit } from "../ui/text";

export function HubPage({
  date,
  meta,
  children,
}: {
  readonly date?: string;
  readonly meta?: ReactNode;
  readonly children: ReactNode;
}) {
  const { stacked } = useTextFit();

  return (
    <Desk>
      <View
        style={{ flexGrow: 1, paddingTop: 26, paddingHorizontal: spacing[5] }}
      >
        <View
          testID="hoje-header"
          style={{
            flexDirection: stacked ? "column" : "row",
            alignItems: stacked ? "stretch" : "flex-start",
            justifyContent: "space-between",
            gap: spacing[3],
          }}
        >
          <Heading date={date} meta={meta} />
          <View
            style={
              stacked
                ? {
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }
                : { alignItems: "flex-end", gap: spacing[3] }
            }
          >
            <StreakStamp />
            <HubMenu />
          </View>
        </View>
        {children}
        <View
          testID="doors"
          style={{
            flexDirection: stacked ? "column" : "row",
            gap: stacked ? 22 : 14,
            marginTop: spacing[8],
          }}
        >
          <PaperLink
            variant="door"
            href={routes.freePlay}
            kicker={messages.hoje.links.freePlayKicker}
            title={messages.hoje.links.freePlay}
            lead={messages.hoje.links.freePlayLead}
            mark={<FreePlayMark />}
            markWidth={28}
            tilt={-0.6}
            tapeTilt={-4}
          />
          <PaperLink
            variant="door"
            href={routes.archive}
            kicker={messages.hoje.links.archiveKicker}
            title={messages.hoje.links.archive}
            lead={messages.hoje.links.archiveLead}
            mark={<ArchiveMark />}
            markWidth={36}
            tilt={0.5}
            tapeTilt={3}
          />
        </View>
        <SignOff />
        <View
          testID="ad-seat"
          aria-hidden
          style={{
            minHeight: adSlotPlacements["hub-mobile"].minHeightPx,
            marginTop: "auto",
            marginBottom: spacing[5],
          }}
        />
        <Footer />
      </View>
    </Desk>
  );
}

function Heading({
  date,
  meta,
}: {
  readonly date: string | undefined;
  readonly meta: ReactNode;
}) {
  const { palette } = useTheme();
  const { scale, stacked } = useTextFit();
  // Under 375 the meta wraps to two lines, kept so the day mark moves nothing.
  const metaHeight = useWindowDimensions().width < 375 ? 38 : 20;
  const dateLine = [type.date, { color: palette.ink }];

  return (
    <View style={{ flex: stacked ? undefined : 1, alignItems: "flex-start" }}>
      <Pressable
        testID="wordmark"
        accessible={false}
        onLongPress={
          flags.devScreens
            ? () => {
                router.push("/telas");
              }
            : undefined
        }
      >
        <Wordmark label={copy.wordmark} detailed />
      </Pressable>
      <Text
        style={[
          type.note,
          {
            marginTop: spacing[1],
            fontSize: 12,
            lineHeight: 18,
            color: palette.ink2,
          },
        ]}
      >
        {messages.brand.tagline}
      </Text>
      <View
        testID="date"
        accessible={date !== undefined}
        style={{
          minHeight: 2 * type.date.lineHeight * scale,
          marginTop: spacing[2],
        }}
      >
        {date === undefined ? null : (
          <>
            <Text style={dateLine}>{`${formatWeekday(date)},`}</Text>
            <Text style={dateLine}>{formatTitleDate(date)}</Text>
          </>
        )}
      </View>
      <View
        testID="progress"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: spacing[3],
          minHeight: metaHeight * scale,
          marginTop: 5,
        }}
      >
        {meta}
      </View>
    </View>
  );
}

function Footer() {
  const { palette } = useTheme();
  const words = messages.hoje.footer;
  const pages = [
    [words.privacy, routes.privacy],
    [words.terms, routes.terms],
  ] as const;

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        rowGap: spacing[2],
        columnGap: spacing[6],
        paddingBottom: spacing[3],
      }}
    >
      {pages.map(([label, href]) => (
        <TextLink
          key={href}
          label={label}
          quiet
          onPress={() => {
            router.push(href);
          }}
        />
      ))}
      <Text
        style={[
          type.note,
          {
            width: "100%",
            fontSize: 12,
            lineHeight: 18,
            textAlign: "center",
            color: palette.ink2,
          },
        ]}
      >
        {words.company}
      </Text>
    </View>
  );
}

function SignOff() {
  const { palette } = useTheme();

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing[2],
        marginVertical: spacing[6],
      }}
    >
      <BrandMark size={20} />
      <Text
        style={[type.tagline, { textAlign: "center", color: palette.ink2 }]}
      >
        {messages.brand.signOff}
      </Text>
    </View>
  );
}
