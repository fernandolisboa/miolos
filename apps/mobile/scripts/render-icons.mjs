import { mkdir } from "node:fs/promises";

import { accentKey } from "@miolos/ui/accents";
import { BRAIN, BRAIN_LOBES, brandMarkCut } from "@miolos/ui/brand-mark";
import { dark, light } from "@miolos/ui/tokens";
import sharp from "sharp";

const out = new URL("../assets/images/", import.meta.url);
const SIZE = 1024;

function brain(paint, x, y, size) {
  const cut = brandMarkCut(true);
  const cells = cut.cells
    .map(
      ({ x, y, lobe }) =>
        `<rect fill="${paint.lobe(BRAIN_LOBES[lobe])}" x="${x}" y="${y}" width="${cut.side}" height="${cut.side}" rx="${cut.radius}"/>`,
    )
    .join("");
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${cut.viewBox}"><path fill="${paint.paper}" d="${BRAIN}"/>${cells}<path fill="none" stroke="${paint.ink}" stroke-width="${cut.outline}" stroke-linejoin="round" d="${BRAIN}"/></svg>`;
}

function colours(palette) {
  return {
    desk: palette.paperDesk,
    shadow: palette.accentApp,
    paper: palette.paperCard,
    line: palette.line,
    ink: palette.ink,
    lobe: (name) => palette[accentKey[name]],
  };
}

const tinted = {
  desk: "#000000",
  shadow: "#808080",
  paper: "#1A1A1A",
  line: "#4D4D4D",
  ink: "#FFFFFF",
  lobe: () => "#B3B3B3",
};

const monochrome = {
  paper: "none",
  ink: "#FFFFFF",
  lobe: () => "#FFFFFF",
};

// The geometry of apps/web/scripts/app-icon.svg, the web's master.
function card(paint) {
  return `<g transform="rotate(2 256 256)"><rect x="118" y="118" width="300" height="300" rx="26" fill="${paint.shadow}" opacity="0.3"/><rect x="102" y="102" width="300" height="300" rx="26" fill="${paint.paper}" stroke="${paint.line}" stroke-width="4"/>${brain(paint, 122, 122, 260)}</g>`;
}

async function write(name, inner, { background, scale = 1 } = {}) {
  const shift = (512 * (1 - scale)) / 2;
  const fill = background
    ? `<rect width="512" height="512" fill="${background}"/>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 512 512">${fill}<g transform="translate(${shift} ${shift}) scale(${scale})">${inner}</g></svg>`;
  const image = sharp(Buffer.from(svg));
  await (background ? image.removeAlpha() : image)
    .png({ compressionLevel: 9 })
    .toFile(new URL(name, out).pathname);
}

await mkdir(out, { recursive: true });

const day = colours(light);
const night = colours(dark);
// Android masks an adaptive icon to its central 72 of 108dp.
const ADAPTIVE = 0.8;

await write("icon.png", card(day), { background: day.desk });
await write("icon-dark.png", card(night), { background: night.desk });
await write("icon-tinted.png", card(tinted), { background: tinted.desk });
await write("adaptive-foreground.png", card(day), { scale: ADAPTIVE });
await write("adaptive-monochrome.png", brain(monochrome, 96, 96, 320), {
  scale: ADAPTIVE,
});
await write("splash.png", brain(day, 56, 56, 400));
await write("splash-dark.png", brain(night, 56, 56, 400));
