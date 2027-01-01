# ADR-0172 — The app is checked as a release build on both platforms

**Status:** Accepted — 2026-12-24 (issue #477)
**Amended by:** [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) (#488) — decision 6: the development screens open from `/telas`, by a long press on the wordmark.
**Depends on:** [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md)
**Amends:** [ADR-0019](./0019-per-game-subpath-exports-in-packages-games.md) (`./golden` is a subpath that is not a game: a check table that imports every engine, for tests and the app's check screen)
**Amended by:** [ADR-0173](./0173-native-free-play-generates-on-a-worker-runtime.md) (#479) — decision 3: the offline flow (`sem-rede`) runs on Android only, because the simulator has no airplane mode; [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md) (#482) — decision 6: *Partida de Sudoku* joins the development screens; [ADR-0186](./0186-native-cruzadinha-types-with-its-own-keys.md) (#486) — decision 6: *Partida de Cruzadinha* joins them; #484 and #483 (no ADR) — decision 6: so do *Partida de Rainhas* and *Partida de Nonogram*; [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decision 6: so does *Partida de Campo Minado*; [ADR-0190](./0190-native-termo-judges-a-row-in-place-and-draws-its-words-on-the-js-thread.md) (#487) — decision 6: so does *Partida de Termo*.

## Context

`packages/games` promises that a seed gives the same puzzle everywhere, and until now only Node and browsers proved it. The app runs on Hermes, whose `Intl` is each platform's own. Unit tests run on Node, so they cannot see a missing font, a shrunk class or a different engine.

## Decision

1. **Two layers.** `jest-expo` with React Native Testing Library covers logic and semantics on Node, inside the usual gate. `.github/workflows/mobile.yml` builds the app and drives it on an Android emulator and an iOS simulator.
2. **CI builds in release mode**, signed with the template's public debug key on Android and ad hoc on iOS (#488): an unsigned simulator app has no application identifier, so its Keychain refuses it, and the job fails when the identifier is missing. A debug build loads its code from a development server and skips Hermes bytecode and R8, so it would check a different app from the one players get.
3. **Maestro drives both platforms with the same flows** (`apps/mobile/.maestro`), pinned by version and digest in `scripts/maestro.sh`. It takes the screenshots an issue needs as evidence. Each platform builds once, and shards run the lists in `.maestro/shards.json` on that build (#488); each shard checks its own screenshot count. A flow runs a second time only when its logs show a device fault that says nothing about the app, and then even if Maestro called it passed, because a driver that dies on a screenshot leaves an image of one pixel: the emulator dropped its adb link (`device offline`), the iOS simulator, still busy after its first boot, answered Maestro's driver too late and the driver died (`Failed to get list of active applications`, `Failed to get screenshot`, `Failed to resolve query: Timed out`) or never started (`encountered an error` from its runner), or it registered its touch screen twice for one tap, missed the finger going up and cancelled the touch (`digitizer did disappear` with a contact still `touching`; without that contact the line follows every good touch). Any other failure stands. On iOS each shard first runs `motor` once and ignores the result: 8 of the 10 iOS shards that failed from 2026-12-29 to 2027-01-01 broke 5 to 10 minutes after the simulator booted, and that run takes up most of that time.
4. **The engine check runs on the device.** `@miolos/games/golden` pins one result per generator and seed. The package's own tests and the app's *Motor* screen read the same table, and *Motor* adds the date formats our copy uses. One mismatch fails the job.
5. **The app's bundle is scanned for the Termo answer list** (`scripts/check-bundle.mjs`), because an import ban cannot see a leak through a package.
6. ***Galeria*, *Motor*, *Atualizar* (a preview of the update screen) and *Partida* (a fixed Binairo game for the flows) exist only in development** and in bundles built with `EXPO_PUBLIC_DEV_SCREENS=1`. Their code stays in a store bundle, unreachable.
7. **The app under test talks to a local API** (#488): `apps/api/scripts/local-api.ts` serves the real route handlers over PGlite, with nearly finished puzzles for today, tomorrow and four past days (#491), and each shard starts its own. The app is built against it over plain http, which Android allows only in such a build; a shard fails when the app never reached it. A proxy to Neon (a build on every runner) and a Postgres service (none on macOS) were rejected.

## Consequences

- The workflow runs only when the app's inputs, or the API it is checked against, change, so it cannot be a required check: it would hang on every other PR. An agent merges only when it is green or did not run.
- An intended change to a generator updates `packages/games/src/golden/index.ts` in the same PR.
- The simulator and the emulator are not phones. Performance and haptics still need a device.

## Rejected

- **Detox or Appium:** both need more native setup than two flows earn.
- **The Hermes command-line binary on Linux:** it would check the generators faster, and nothing about `Intl`, which each platform supplies.
