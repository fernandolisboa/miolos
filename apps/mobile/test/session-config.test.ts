import config from "../app.config";

it("T-MOB-S1187 keeps the token out of Android backups, and asks for no biometrics", () => {
  expect(config.android?.allowBackup).toBe(false);
  expect(config.plugins).toContainEqual([
    "expo-secure-store",
    { faceIDPermission: false },
  ]);
  expect(config.android?.blockedPermissions).toEqual(
    expect.arrayContaining([
      "android.permission.USE_BIOMETRIC",
      "android.permission.USE_FINGERPRINT",
    ]),
  );
});
