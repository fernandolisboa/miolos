import { messages, routes } from "@miolos/play/i18n";
import { accentKey } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { View } from "react-native";

import { copy } from "../copy";
import { devCopy } from "../dev/copy";
import { flags } from "../dev/flags";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { Desk } from "../ui/desk";
import { PaperLink } from "../ui/paper-link";
import { Wordmark } from "../ui/wordmark";

const MARK = [
  { left: 0, top: 4, tilt: "-8deg", accent: "termo" },
  { left: 6.7, top: 0.7, tilt: "5deg", accent: "queens" },
  { left: 12.6, top: 6.8, tilt: "-3deg", accent: "sudoku" },
] as const;

function FreePlayMark() {
  const { palette } = useTheme();

  return (
    <View style={{ aspectRatio: 6 / 5 }}>
      {MARK.map(({ left, top, tilt, accent }) => (
        <View
          key={accent}
          style={{
            position: "absolute",
            left,
            top,
            width: "55%",
            aspectRatio: 1,
            borderRadius: 3,
            backgroundColor: palette[accentKey[accent]],
            transform: [{ rotate: tilt }],
          }}
        />
      ))}
    </View>
  );
}

export default function Home() {
  return (
    <Desk>
      <View
        style={{
          paddingTop: 26,
          paddingHorizontal: spacing[5],
          paddingBottom: spacing[6],
          gap: spacing[8],
          alignItems: "center",
        }}
      >
        <Wordmark label={copy.wordmark} detailed />
        <View style={{ width: "48%" }}>
          <PaperLink
            variant="door"
            href={routes.freePlay}
            kicker={messages.hoje.links.freePlayKicker}
            title={messages.hoje.links.freePlay}
            lead={messages.hoje.links.freePlayLead}
            mark={<FreePlayMark />}
            tilt={-0.6}
            tapeTilt={-4}
          />
        </View>
        {flags.devScreens ? (
          <View style={{ alignSelf: "stretch", gap: spacing[3] }}>
            <Button
              variant="paper"
              label={devCopy.gallery}
              onPress={() => {
                router.push("/galeria");
              }}
            />
            <Button
              variant="paper"
              label={devCopy.engine}
              onPress={() => {
                router.push("/motor");
              }}
            />
            <Button
              variant="paper"
              label={devCopy.update}
              onPress={() => {
                router.push("/atualizar");
              }}
            />
            <Button
              variant="paper"
              label={devCopy.game}
              onPress={() => {
                router.push("/partida");
              }}
            />
          </View>
        ) : null}
      </View>
    </Desk>
  );
}
