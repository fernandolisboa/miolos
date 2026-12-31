import { messages } from "@miolos/play/i18n";
import type { BoardEdits } from "@miolos/play/play/undo";
import { shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  useWindowDimensions,
  View,
  type HostInstance,
} from "react-native";

import { SettingsSheet } from "../settings/settings-sheet";
import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { PaperTag } from "../ui/paper-tag";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import type { PlayGame, PlayReadouts } from "./play-frame";
import { Text } from "../ui/text";

export type ResetCopy = Readonly<
  Record<"label" | "question" | "cancel", string>
>;

const nothing = () => undefined;

export function ControlsRow({
  game,
  clock,
  edits,
  children,
}: {
  readonly game: PlayGame;
  readonly clock: boolean;
  readonly edits: Pick<
    PlayReadouts,
    "onUndo" | "onRedo" | "onReset" | "resetCopy"
  > | null;
  readonly children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const [settings, setSettings] = useState(false);
  const question = useRef<HostInstance>(null);
  const trigger = useRef<HostInstance>(null);
  const refocus = useRef(false);
  const onReset = edits?.onReset ?? null;
  const copy = edits?.resetCopy ?? messages.play.reset;

  if (onReset === null && confirming) {
    setConfirming(false);
  }

  useEffect(() => {
    const target = confirming ? question.current : trigger.current;
    if (target !== null && (confirming || refocus.current)) {
      AccessibilityInfo.sendAccessibilityEvent(target, "focus");
    }
    refocus.current = confirming;
    if (!confirming) {
      return;
    }
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      setConfirming(false);
      return true;
    });
    return () => {
      back.remove();
    };
  }, [confirming]);

  return (
    <View style={{ marginTop: spacing[3] }}>
      <View
        testID="controls"
        aria-hidden={confirming}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          rowGap: spacing[3],
          minHeight: touchTargetMin,
          opacity: confirming ? 0 : 1,
          pointerEvents: confirming ? "none" : "auto",
        }}
      >
        <View style={{ flexDirection: "row", flexShrink: 1, flexWrap: "wrap" }}>
          {edits === null ? null : (
            <>
              {edits.onUndo === undefined ? null : (
                <UndoPair onUndo={edits.onUndo} onRedo={edits.onRedo ?? null} />
              )}
              {edits.onReset === undefined ? null : (
                <Button
                  ref={trigger}
                  variant="quiet"
                  label={copy.label}
                  disabled={onReset === null}
                  onPress={() => {
                    setConfirming(true);
                  }}
                />
              )}
              <Button
                variant="quiet"
                label={messages.settings.games.dialog.trigger}
                onPress={() => {
                  setSettings(true);
                }}
              />
            </>
          )}
        </View>
        {children}
      </View>
      {confirming ? (
        <Ask
          copy={copy}
          question={question}
          onCancel={() => {
            setConfirming(false);
          }}
          onConfirm={() => {
            setConfirming(false);
            onReset?.();
          }}
        />
      ) : null}
      {settings ? (
        <SettingsSheet
          game={game}
          clock={clock}
          onClose={() => {
            setSettings(false);
          }}
        />
      ) : null}
    </View>
  );
}

function UndoPair({ onUndo, onRedo }: Pick<BoardEdits, "onUndo" | "onRedo">) {
  const narrow = useWindowDimensions().width < 390;

  return (
    <View style={{ flexDirection: "row", marginLeft: -5 }}>
      <PaperTag
        kind="undo"
        label={messages.play.undo}
        disabled={onUndo === null}
        onPress={onUndo ?? nothing}
      />
      <View style={narrow ? { marginLeft: -4, marginRight: -2 } : null}>
        <PaperTag
          kind="redo"
          label={messages.play.redo}
          disabled={onRedo === null}
          onPress={onRedo ?? nothing}
        />
      </View>
    </View>
  );
}

function Ask({
  copy,
  question,
  onCancel,
  onConfirm,
}: {
  readonly copy: ResetCopy;
  readonly question: Ref<HostInstance>;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const { palette } = useTheme();

  return (
    <View
      testID="reset-confirm"
      onAccessibilityEscape={onCancel}
      style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
    >
      <Raised
        offset={shadows.sm}
        shadowColor={alpha(palette.ink, 0.18)}
        faceStyle={{
          gap: spacing[2],
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[4],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text ref={question} style={[type.body, { color: palette.ink }]}>
          {copy.question}
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: spacing[4],
          }}
        >
          <Button variant="quiet" label={copy.cancel} onPress={onCancel} />
          <Button variant="confirm" label={copy.label} onPress={onConfirm} />
        </View>
      </Raised>
    </View>
  );
}
