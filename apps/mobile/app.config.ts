import { dark, light } from "@miolos/ui/tokens";
import type { ExpoConfig } from "expo/config";
import { AndroidConfig, withAndroidManifest } from "expo/config-plugins";

const images = "./assets/images";

const fonts = [
  "Fraunces-400-20",
  "Fraunces-400i-13",
  "Fraunces-450-20",
  "Fraunces-500-20",
  "Fraunces-550-20",
  "Fraunces-550-22",
  "Fraunces-550-26",
  "Fraunces-550-28",
  "Fraunces-550-30",
  "Fraunces-550-34",
  "Fraunces-550i-20",
  "Fraunces-600-20",
  "Fraunces-600-22",
  "Fraunces-600-26",
  "Fraunces-600-30",
  "Fraunces-600-40",
  "Fraunces-600i-14",
  "Fraunces-600i-24",
  "Fraunces-600i-28",
  "Fraunces-600i-30",
  "InstrumentSans-400",
  "InstrumentSans-500",
  "InstrumentSans-600",
  "InstrumentSans-700",
].map((name) => `./assets/fonts/${name}.ttf`);

const config: ExpoConfig = {
  name: "Miolos",
  slug: "miolos",
  scheme: "miolos",
  version: "0.1.0",
  platforms: ["ios", "android"],
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  backgroundColor: light.paperDesk,
  icon: `${images}/icon.png`,
  ios: {
    bundleIdentifier: "app.miolos",
    supportsTablet: false,
    icon: {
      light: `${images}/icon.png`,
      dark: `${images}/icon-dark.png`,
      tinted: `${images}/icon-tinted.png`,
    },
    infoPlist: { CFBundleDevelopmentRegion: "pt-BR" },
  },
  android: {
    package: "app.miolos",
    allowBackup: false,
    blockedPermissions: [
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.VIBRATE",
      "android.permission.USE_BIOMETRIC",
      "android.permission.USE_FINGERPRINT",
    ],
    adaptiveIcon: {
      backgroundColor: light.paperDesk,
      foregroundImage: `${images}/adaptive-foreground.png`,
      monochromeImage: `${images}/adaptive-monochrome.png`,
    },
  },
  plugins: [
    ["expo-router", { sitemap: false }],
    ["expo-font", { fonts }],
    ["expo-secure-store", { faceIDPermission: false }],
    [
      "expo-splash-screen",
      {
        image: `${images}/splash.png`,
        imageWidth: 200,
        backgroundColor: light.paperDesk,
        dark: {
          image: `${images}/splash-dark.png`,
          backgroundColor: dark.paperDesk,
        },
      },
    ],
  ],
};

const apiUrl = process.env.EXPO_PUBLIC_API_URL as string | undefined;

// Only a build pointed at a plain-http API, which no store build is, needs it.
export default apiUrl?.startsWith("http://")
  ? withAndroidManifest(config, (mod) => {
      AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$[
        "android:usesCleartextTraffic"
      ] = "true";
      return mod;
    })
  : config;
