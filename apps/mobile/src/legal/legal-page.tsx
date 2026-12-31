import type { LegalBlock, LegalPage } from "@miolos/play/legal/page";
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Linking, View } from "react-native";

import { useTheme } from "../theme";
import { PageFrame } from "../ui/page-frame";
import { SectionHeading } from "../ui/section-heading";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

const LINE = 22;
const BULLET = 5;

export function LegalScreen({
  page,
  children,
}: {
  readonly page: LegalPage;
  readonly children?: ReactNode;
}) {
  return (
    <PageFrame title={page.title} lead={page.intro}>
      {page.sections.map(({ heading, blocks }) => (
        <View key={heading} style={{ marginTop: spacing[6] }}>
          <SectionHeading>{heading}</SectionHeading>
          {blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </View>
      ))}
      {children}
    </PageFrame>
  );
}

function open(href: string): void {
  if (href.startsWith("/")) {
    router.push(href);
  } else {
    void Linking.openURL(href).catch(() => {});
  }
}

function Block({ block }: { readonly block: LegalBlock }) {
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const body = [type.body, { lineHeight: LINE, color: palette.ink }];
  const spaced = [body, { marginTop: spacing[3] }];

  switch (block.kind) {
    case "paragraph":
      return <Text style={spaced}>{block.text}</Text>;
    case "list":
      return (
        <View style={{ marginTop: spacing[3], gap: spacing[2] }}>
          {block.items.map((item) => (
            <View key={item} style={{ flexDirection: "row" }}>
              <View
                style={{
                  width: BULLET,
                  height: BULLET,
                  marginTop: (LINE * scale - BULLET) / 2,
                  marginRight: spacing[5] - BULLET,
                  borderRadius: BULLET / 2,
                  backgroundColor: palette.ink,
                }}
              />
              <Text style={[body, { flex: 1 }]}>{item}</Text>
            </View>
          ))}
        </View>
      );
    case "linked":
      return (
        <Text style={spaced}>
          {block.lead}{" "}
          <Text
            accessibilityRole="link"
            onPress={() => {
              open(block.href);
            }}
            style={{
              textDecorationLine: "underline",
              textDecorationColor: palette.ink2,
            }}
          >
            {block.label}
          </Text>
          .
        </Text>
      );
    case "revision":
      return (
        <Text
          style={[type.note, { marginTop: spacing[4], color: palette.ink2 }]}
        >
          {block.text}
        </Text>
      );
  }
}
