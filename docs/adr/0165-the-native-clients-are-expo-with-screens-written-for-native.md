# ADR-0165 — The native clients are Expo, with screens written for native

**Status:** Accepted — 2026-12-24 (issue #477; Fernando's choice the same day)
**Depends on:** [ADR-0002](./0002-plain-react-web-ui-not-universal-rn-web.md), whose open question ("the shape of the native client") this closes
**Amends:** [ADR-0119](./0119-the-brand-mark-is-a-brain-built-from-grid-cells.md) decisions 2 and 5 (the drawing's data moves to `packages/ui`; the app has its own icon outputs)

## Context

The founding handoff promises iOS and Android after the web launch, and the app must look like the site. The rules are portable: `packages/games` and `packages/core` are plain TypeScript. The screens are not, since the web's are CSS and DOM.

## Decision

1. **One Expo (React Native) app, `apps/mobile`, for both stores.** Its screens are written for native against `DESIGN.md`, the tokens and the shipped web screens. Components are not shared with the web (ADR-0002).
2. **One source for the tokens.** `packages/ui/src/tokens.ts` holds the values; `pnpm --filter @miolos/ui generate:tokens` writes `tokens.css`, which stays committed. The brand mark's outline and cells live beside them and both apps draw from them.
3. **Parity.** Until the app is public, the site leads. Once it is public, a product change on the site ships to the app in the same PR or files an issue labelled `native-parity`.
4. **Native projects are generated.** `ios/` and `android/` come from `expo prebuild` and are not committed; a native setting is a line in `app.config.ts`.
5. **Phones only.** An iPad runs the phone layout.

## Consequences

- Every visual change after launch is done twice. That is the known price of decision 1.
- React Native sets variable font axes only from Android 8 and the app installs from Android 7, so each `{weight, opsz}` pair is a static file cut by `apps/mobile/scripts/build-fonts.py`. A new text size at a display weight needs its own cut; asking for the wrong one fails in silence, so `T-MOB-S17…S20` check the files.
- Hermes has no `Intl.ListFormat`. Shared code must not use it.
- On iOS, Hermes builds `formatToParts` by splitting the text at every character that is not a letter or a digit, so a month or weekday name comes back under the wrong type. Shared code reads parts only from all-digit dates (`todaySaoPauloDate`); words come from `format`. *Motor* runs the shared date functions on both platforms.
- On iOS the navigator's screens own the status bar, so React Native's `StatusBar` does nothing. A screen sets `statusBarStyle`.
- A hard shadow is a second view that stays still under the face (`src/ui/raised.tsx`), because `boxShadow` needs Android 9 and the app installs from Android 7.
- The reduced-motion setting is read when the app starts. Turning it on while the app is open keeps the 1–2px press transition until the next launch.
- `expo-router` brings Reanimated, Worklets and Gesture Handler into the build, so they are pinned as direct dependencies at the SDK's versions.
- The theme choice is remembered under the site's own key, `miolos-theme`, and applied before the first render (#492).

## Rejected

- **The site's screens in a Capacitor shell:** cheaper, and a probe ran them, but it is more exposed to Apple's guideline 4.2 and feels less native.
- **Two native apps:** twice the screens for one developer, and no use of the TypeScript packages.
