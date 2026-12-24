import { spacing } from "@miolos/ui/tokens";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { devCopy } from "./copy";
import { engineChecks, runCheck, type CheckResult } from "./engine-check";

export function EngineCheckScreen() {
  const { palette } = useTheme();
  const [results, setResults] = useState<readonly CheckResult[]>([]);

  // One check per tick, so each result paints before the next blocks the thread.
  useEffect(() => {
    const next = engineChecks[results.length];
    if (next === undefined) {
      return;
    }
    const timer = setTimeout(() => {
      const result = runCheck(next);
      setResults((done) => [...done, result]);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [results]);

  const passed = results.filter((result) => result.ok).length;
  const finished = results.length === engineChecks.length;
  const ink = { color: palette.ink };

  return (
    <Desk>
      <View style={{ padding: spacing[4], gap: spacing[2] }}>
        <Text accessibilityRole="header" style={[type.screenTitle, ink]}>
          {devCopy.engine}
        </Text>
        {finished ? (
          <View>
            <Text testID="engine-result" style={[type.cardTitle, ink]}>
              {devCopy.engineResult(passed, engineChecks.length)}
            </Text>
            {passed === engineChecks.length ? (
              <Text testID="engine-passed" style={[type.body, ink]}>
                {devCopy.enginePassed}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text style={[type.body, ink]}>{devCopy.engineRunning}</Text>
        )}
        {results.map((result) => (
          <View key={result.name}>
            <Text style={[type.note, ink]}>
              {devCopy.engineLine(result.name, result.ok, result.ms)}
            </Text>
            {result.ok ? null : (
              <Text style={[type.note, { color: palette.ink2 }]}>
                {`${result.expected} / ${result.got}`}
              </Text>
            )}
          </View>
        ))}
      </View>
    </Desk>
  );
}
