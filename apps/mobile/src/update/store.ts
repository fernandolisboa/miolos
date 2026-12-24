import type { AppPlatform } from "@miolos/core";

export const storeUrl: Readonly<Record<AppPlatform, string>> = {
  // TODO(#494): the app's own page, once App Store Connect has an id for it.
  ios: "https://apps.apple.com/br",
  android: "https://play.google.com/store/apps/details?id=app.miolos",
};
