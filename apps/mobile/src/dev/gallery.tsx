import type { Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { useState, type ReactNode } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import {
  accentTint,
  getThemeChoice,
  setThemeChoice,
  useTheme,
  type ThemeChoice,
} from "../theme";
import { BrandMark } from "../ui/brand-mark";
import { Button } from "../ui/button";
import { ChipGroup } from "../ui/chip-group";
import { Desk } from "../ui/desk";
import { PaperTag } from "../ui/paper-tag";
import { PlayTitle } from "../ui/play-title";
import { Raised } from "../ui/raised";
import { Switch } from "../ui/switch";
import { TapedCard } from "../ui/taped-card";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";
import { devCopy } from "./copy";
import { Text } from "../ui/text";

const THEMES: readonly ThemeChoice[] = ["system", "light", "dark"];
const LEVELS = ["easy", "medium", "hard"] as const;
const CARDS = [
  { accent: "sudoku", tilt: -0.8, tapeTilt: -4 },
  { accent: "nonogram", tilt: 0.6, tapeTilt: 3 },
] as const;
const nothing = () => undefined;

function Section({
  name,
  children,
}: {
  readonly name: keyof typeof devCopy.sections;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const slug = name.replace(/[A-Z]/g, (upper) => `-${upper.toLowerCase()}`);

  return (
    <View testID={`gallery-${slug}`} style={{ gap: spacing[3] }}>
      <Text style={[type.kicker, { color: palette.ink2 }]}>
        {devCopy.sections[name]}
      </Text>
      {children}
    </View>
  );
}

const row = {
  flexDirection: "row",
  flexWrap: "wrap",
  alignItems: "center",
  gap: spacing[3],
} as const;

export function Gallery() {
  const { palette } = useTheme();
  const [theme, setTheme] = useState(getThemeChoice);
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("easy");
  const [checked, setChecked] = useState(false);
  const accent: Accent = "sudoku";
  const ink = { color: palette.ink };

  return (
    <Desk>
      <View style={{ padding: spacing[4], gap: spacing[6] }}>
        <Text accessibilityRole="header" style={[type.screenTitle, ink]}>
          {devCopy.gallery}
        </Text>
        <ChipGroup
          label={devCopy.theme.label}
          accent={accent}
          selected={theme}
          options={THEMES.map((key) => ({ key, label: devCopy.theme[key] }))}
          onSelect={(next) => {
            setTheme(next);
            setThemeChoice(next);
          }}
        />
        <Section name="brand">
          <View style={row}>
            <Wordmark label={copy.wordmark} detailed />
            <Wordmark label={copy.wordmark} />
          </View>
          <View style={row}>
            <BrandMark size={64} detailed />
            <BrandMark size={32} />
          </View>
        </Section>
        <Section name="raised">
          <Raised
            offset={6}
            shadowColor={accentTint(palette, accent, 0.2)}
            faceStyle={{
              padding: spacing[4],
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text style={[type.body, ink]}>{devCopy.raised}</Text>
          </Raised>
        </Section>
        <Section name="tapedCard">
          <View style={[row, { paddingTop: spacing[2] }]}>
            {CARDS.map((card) => (
              <View key={card.accent} style={{ width: 160 }}>
                <TapedCard {...card}>
                  <Text style={[type.kicker, { color: palette.ink2 }]}>
                    {devCopy.cardKicker}
                  </Text>
                  <Text style={[type.cardTitle, ink]}>{devCopy.cardTitle}</Text>
                </TapedCard>
              </View>
            ))}
          </View>
        </Section>
        <Section name="button">
          {[false, true].map((disabled) => {
            const named = (label: string) =>
              disabled ? devCopy.button.disabled(label) : label;
            return (
              <View key={String(disabled)} style={row}>
                <Button
                  variant="accent"
                  accent={accent}
                  label={named(devCopy.button.accent)}
                  disabled={disabled}
                  onPress={nothing}
                />
                {(["ink", "paper", "quiet"] as const).map((variant) => (
                  <Button
                    key={variant}
                    variant={variant}
                    label={named(devCopy.button[variant])}
                    disabled={disabled}
                    onPress={nothing}
                  />
                ))}
              </View>
            );
          })}
        </Section>
        <Section name="paperTag">
          <View style={row}>
            <PaperTag kind="undo" label={devCopy.undo} onPress={nothing} />
            <PaperTag kind="redo" label={devCopy.redo} onPress={nothing} />
            <PaperTag
              kind="undo"
              label={devCopy.undoOff}
              disabled
              onPress={nothing}
            />
            <PaperTag
              kind="redo"
              label={devCopy.redoOff}
              disabled
              onPress={nothing}
            />
          </View>
        </Section>
        <Section name="chip">
          <ChipGroup
            label={devCopy.levels.label}
            accent="nonogram"
            selected={level}
            options={LEVELS.map((key) => ({ key, label: devCopy.levels[key] }))}
            onSelect={setLevel}
          />
        </Section>
        <Section name="switch">
          <View style={row}>
            <Switch
              checked={checked}
              label={checked ? devCopy.switch.on : devCopy.switch.off}
              accessibilityLabel={devCopy.switch.label}
              onToggle={setChecked}
            />
            <Switch
              checked
              disabled
              label={devCopy.switch.on}
              accessibilityLabel={devCopy.switch.disabled}
              onToggle={nothing}
            />
          </View>
        </Section>
        <Section name="playTitle">
          <PlayTitle
            title={devCopy.cardTitle}
            rules={devCopy.rules}
            rulesLabel={devCopy.rulesLabel}
            accent={accent}
          />
        </Section>
      </View>
    </Desk>
  );
}
