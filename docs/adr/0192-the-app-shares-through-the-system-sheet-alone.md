# ADR-0192 — The app shares through the system sheet alone, from a fixed address

**Status:** Accepted — 2026-12-26 (issue #489)
**Depends on:** [ADR-0013](./0013-canonical-domain-and-pt-br-routes.md), [ADR-0165](./0165-the-native-clients-are-expo-with-screens-written-for-native.md), [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md)
**Amends, for the app only:** [ADR-0054](./0054-the-share-is-plain-text-and-the-card-is-a-nameplate.md) decision 4 (one mechanism, not two) and decision 5 (where the origin comes from); [ADR-0065](./0065-a-cross-device-done-day-opens-a-completed-view.md) decision 1 and [ADR-0191](./0191-the-app-carries-its-session-in-the-transport-and-hoje-shows-only-the-servers-day.md) (what #489 owed is paid: a game done elsewhere now opens the site's completed view, except *Ver estatísticas*, which comes with #492)

## Context

A finished daily in the app ends on the site's conclusion, with its share button. The site tries the browser's sheet and falls back to the clipboard, because a desktop browser may have no sheet. A phone always has one, and its sheet already offers *Copy*. The text itself must stay the site's, byte for byte: both clients call `buildShareText` in `packages/play`.

## Decision

1. **`Share.share({ message })` from React Native, and nothing else.** No `url` and no `title`: with a `url` too, iOS hands the target app two items, and what is pasted stops being one string.
2. **No clipboard fallback.** If the sheet cannot open, a line under the button says so and asks to try again.
3. **What the sheet reports back is ignored.** Android answers *shared* even when the player closed it, so the app claims nothing. The button is never disabled while it waits, because iOS may answer only once the sheet is gone.
4. **The link's origin is the constant `https://miolos.app`,** not a build variable. A test build with a wrong variable would paste a dead address into other people's chats, where nobody can fix it.

## Consequences

- No new dependency and no clipboard permission notice.
- A share from a test build or the local API points at the real site, where that day may show another puzzle.
- If the site's address changes, the app needs a release. Old versions keep pasting the old address, which must then redirect.
- The device flows open the sheet once and close it. It is another process, so they only time and record it: a unit test proves the string on each side.

## Rejected

- **`expo-sharing`:** it shares files, not text.
- **`expo-clipboard` with a *Resultado copiado.* line:** one more dependency for what the sheet already offers.
- **An image card:** ADR-0054 keeps the share plain text, and the app follows the site.
