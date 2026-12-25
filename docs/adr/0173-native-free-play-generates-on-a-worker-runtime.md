# ADR-0173 — Native free play generates on a worker runtime

**Status:** Accepted — 2026-12-24 (issue #479)
**Depends on:** [ADR-0011](./0011-free-play-is-generated-on-the-client.md), [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md)
**Amends:** [ADR-0111](./0111-cruzadinha-free-play-offers-5x5-or-7x7.md) decision 4 (a build is async); [ADR-0131](./0131-sudoku-free-play-offers-diagonal-and-formas.md) decision 1 (a second file imports the variant engine); [ADR-0172](./0172-the-app-is-checked-as-a-release-build-on-both-platforms.md) decision 3 (the offline flow is Android only)
**Amended by:** [ADR-0174](./0174-native-sudoku-taps-cells-and-races-three-workers.md) (#482) — decision 1: Sudoku races three runtimes; its jobs are short turns, so a new level waits for one turn at most. *Motor*'s freeze check covers Sudoku too, apart from Binairo.
**Amended by:** [ADR-0189](./0189-native-campo-minado-taps-one-grid-and-lets-the-page-scroll.md) (#485) — decision 1: Campo Minado deals on the JS thread, in about a millisecond.
**Amended by:** [ADR-0190](./0190-native-termo-judges-a-row-in-place-and-draws-its-words-on-the-js-thread.md) (#487) — decision 1: Termo draws its words on the JS thread, which holds its dictionary anyway.

## Context

The engines are synchronous. On Hermes release bytecode on a server, Sudoku difícil takes 1.5 s at the median and 5 s at p95 (n = 11); a slow phone is assumed 4 times slower (a guess). Single seeds on the CI devices, timed on the JS thread: Sudoku weekday 7 263-818 ms, Diagonal 1.2-1.3 s, Formas 1.1-1.3 s, Binairo weekday 7 224-272 ms. On the JS thread the screen is frozen all that time.

## Decision

1. **Puzzles are generated on a worklet runtime**, one for the app, in `apps/mobile/src/free-play/off-thread.ts`, with one function per game. It uses worklets' **Bundle Mode**, so the worker imports the engine itself; `packages/games` does not change. Each game is one line in `importForwarding.moduleNames` in `babel.config.js` (`T-MOB-S286`).
2. **`packages/play` never imports worklets.** A game's `build` is async and takes `generate` through `deps`. The web keeps generating on its main thread (ADR-0111) and only gains the `await`.
3. **Only plain data crosses.** A typed error loses its class on the way, so code that catches one runs inside the worker. That is why `packages/play/src/free-play/generate-sudoku.ts` holds Sudoku's retries and may import the walled `@miolos/games/sudoku-variants`.
4. **A patch to worklets 0.13.3** (`patches/react-native-worklets@0.13.3.patch`). `@babel/traverse` 7.29.20 no longer marks an import binding as constant, so the plugin forwarded no import and a release build failed with "Tried to synchronously call a Remote Function". The line is backported from worklets 0.15.0; it goes when Expo's SDK moves to a fixed version.

## Consequences

- *Motor* fails the `Mobile` workflow if the JS thread is blocked for more than 10% of the time it takes to generate 50 Binairo difícil puzzles, the worker's own start included. Only the part of a stop past 50 ms counts. Generated on the JS thread, the same puzzles would block it for about 16-20% on the fastest runner seen and more on the others (estimated from their timings). One long stop, such as a slow worker start, still passes up to about 0.3 s on the fastest runner and 0.7 s on the slowest: read the longest stop on the screen.
- A limit on the longest stop does not work: it was 54 (before the start was counted), 51, 68 and 127 ms in four Android runs, most likely because Maestro and the emulator share the CPU. On the fast runner, generating on the JS thread would have peaked at about 125 ms (estimated).
- Measured (`Mobile` run 51583059455): blocked for 20 ms of 2.2 s on the Android emulator, longest stop 70 ms; never blocked in 5.2 s on the iOS simulator, longest stop 19 ms.
- **The worker removes the freeze, not the wait.** A running job cannot be cancelled, so a new level queues behind it. Small for Binairo; #482 (Sudoku) must solve both.
- Expo's CLI still calls Bundle Mode unstable and not recommended for production. It changes how the whole app is bundled, so both release builds run every flow but the offline one, which is Android only.
- Babel writes the worker files into the worklets package's `.worklets` folder, so Metro's cache lives there too (`metro.config.js`). After a reinstall, `expo start --clear` if a worker file is missing.
- Jest has no runtime: `react-native-worklets` is mocked to run the function on the same thread.

## Rejected

- **Generating on the JS thread** behind "Preparando o puzzle…": enough for Binairo, a freeze of seconds for Sudoku.
- **Sending the engine's functions to a runtime without Bundle Mode:** every function in the engine would need to be a worklet, inside `packages/games`.
- **A generator that yields in steps:** every engine rewritten, for both apps.
- **A native thread module:** native code of our own on two platforms.
