import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { View } from "react-native";

import { Button } from "../ui/button";
import { Desk } from "../ui/desk";
import { devScreens } from "./screens";

export function DevScreens() {
  return (
    <Desk>
      <View style={{ padding: spacing[5], gap: spacing[3] }}>
        {devScreens.map(({ name, label }) => (
          <Button
            key={name}
            variant="paper"
            label={label}
            onPress={() => {
              router.push(`/${name}`);
            }}
          />
        ))}
      </View>
    </Desk>
  );
}
