import { NATIVE_PUSH_PLATFORMS, type NativePushPlatform } from "@miolos/core";

import { openApns } from "./apns";
import { openFcm } from "./fcm";
import type { NativeSend, NativeSenders } from "./transport";

type Opened = { send: NativeSend; close?: () => void };

const OPENERS: Record<NativePushPlatform, () => Promise<Opened | undefined>> = {
  ios: openApns,
  android: openFcm,
};

export async function openNativeSenders(): Promise<{
  sendNative: NativeSenders;
  broken: NativePushPlatform[];
  close: () => void;
}> {
  const sendNative: NativeSenders = {};
  const broken: NativePushPlatform[] = [];
  const closers: (() => void)[] = [];
  for (const platform of NATIVE_PUSH_PLATFORMS) {
    try {
      const opened = await OPENERS[platform]();
      if (opened) {
        sendNative[platform] = opened.send;
        if (opened.close) {
          closers.push(opened.close);
        }
      }
    } catch (thrown) {
      console.error(`native push: ${platform} did not open`, thrown);
      broken.push(platform);
    }
  }
  return {
    sendNative,
    broken,
    close: () => closers.forEach((close) => close()),
  };
}
