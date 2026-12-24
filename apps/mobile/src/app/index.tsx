import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { View } from "react-native";

import { copy } from "../copy";
import { devCopy } from "../dev/copy";
import { flags } from "../dev/flags";
import { Button } from "../ui/button";
import { Desk } from "../ui/desk";
import { Wordmark } from "../ui/wordmark";

export default function Home() {
  return (
    <Desk>
      <View
        style={{
          paddingTop: 26,
          paddingHorizontal: spacing[5],
          gap: spacing[6],
          alignItems: "center",
        }}
      >
        <Wordmark label={copy.wordmark} detailed />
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
          </View>
        ) : null}
      </View>
    </Desk>
  );
}
