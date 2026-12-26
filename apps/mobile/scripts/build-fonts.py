"""Cuts the app's static fonts out of the Google Fonts variable files.

React Native sets font axes only from Android 8, so each {weight, opsz} pair is
a file
(ADR-0165). iOS finds a font by PostScript name and Android by file name, so
both are the family string that src/ui/type.ts uses.

    pip install fonttools==4.63.0
    python3 -I scripts/build-fonts.py
"""

import hashlib
import pathlib
import urllib.request
from io import BytesIO

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SOURCE = "https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/"
FILES = {
    "fraunces": (
        "fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf",
        "177ff6c0f14e5550a3c624247cd1189611d4eb65d000b14944c63d967958abbb",
    ),
    "fraunces-italic": (
        "fraunces/Fraunces-Italic%5BSOFT,WONK,opsz,wght%5D.ttf",
        "b24448c43702fac4ee856781d461a0dfba8d8e594b6e8e190234b75fed2c0e01",
    ),
    "instrument-sans": (
        "instrumentsans/InstrumentSans%5Bwdth,wght%5D.ttf",
        "b24f1812584816958afcf22e22d08e44318c5e51651e25d2438efdde389b33b1",
    ),
}
FRAUNCES = {"SOFT": 0, "WONK": 0}
CUTS = {
    "Fraunces-400-20": ("fraunces", {**FRAUNCES, "wght": 400, "opsz": 20}),
    "Fraunces-400i-13": ("fraunces-italic", {**FRAUNCES, "wght": 400, "opsz": 13}),
    "Fraunces-450-20": ("fraunces", {**FRAUNCES, "wght": 450, "opsz": 20}),
    "Fraunces-500-20": ("fraunces", {**FRAUNCES, "wght": 500, "opsz": 20}),
    "Fraunces-550-20": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 20}),
    "Fraunces-550-22": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 22}),
    "Fraunces-550-26": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 26}),
    "Fraunces-550-28": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 28}),
    "Fraunces-550-30": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 30}),
    "Fraunces-550-34": ("fraunces", {**FRAUNCES, "wght": 550, "opsz": 34}),
    "Fraunces-550i-20": ("fraunces-italic", {**FRAUNCES, "wght": 550, "opsz": 20}),
    "Fraunces-600-20": ("fraunces", {**FRAUNCES, "wght": 600, "opsz": 20}),
    "Fraunces-600-22": ("fraunces", {**FRAUNCES, "wght": 600, "opsz": 22}),
    "Fraunces-600-26": ("fraunces", {**FRAUNCES, "wght": 600, "opsz": 26}),
    "Fraunces-600-30": ("fraunces", {**FRAUNCES, "wght": 600, "opsz": 30}),
    "Fraunces-600-40": ("fraunces", {**FRAUNCES, "wght": 600, "opsz": 40}),
    "Fraunces-600i-14": ("fraunces-italic", {**FRAUNCES, "wght": 600, "opsz": 14}),
    "Fraunces-600i-24": ("fraunces-italic", {**FRAUNCES, "wght": 600, "opsz": 24}),
    "Fraunces-600i-28": ("fraunces-italic", {**FRAUNCES, "wght": 600, "opsz": 28}),
    "Fraunces-600i-30": ("fraunces-italic", {**FRAUNCES, "wght": 600, "opsz": 30}),
    "InstrumentSans-400": ("instrument-sans", {"wdth": 100, "wght": 400}),
    "InstrumentSans-500": ("instrument-sans", {"wdth": 100, "wght": 500}),
    "InstrumentSans-600": ("instrument-sans", {"wdth": 100, "wght": 600}),
    "InstrumentSans-700": ("instrument-sans", {"wdth": 100, "wght": 700}),
}
# The `latin` subset next/font serves the site.
LATIN = (
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,"
    "U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,"
    "U+FEFF,U+FFFD"
)
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts"


def fetch(path, digest):
    data = urllib.request.urlopen(SOURCE + path).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit(f"{path}: unexpected digest")
    return data


def cut(data, name, axes):
    font = instantiateVariableFont(TTFont(BytesIO(data), recalcTimestamp=False), axes)
    options = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(LATIN))
    subsetter.subset(font)
    table = font["name"]
    for name_id in (16, 17, 21, 22, 25):
        table.removeNames(nameID=name_id)
    for name_id, value in ((1, name), (2, "Regular"), (3, name), (4, name), (6, name)):
        table.removeNames(nameID=name_id)
        table.setName(value, name_id, 3, 1, 0x409)
    font.save(OUT / f"{name}.ttf")


sources = {key: fetch(*file) for key, file in FILES.items()}
for name, (source, axes) in CUTS.items():
    cut(sources[source], name, axes)
(OUT / "SHA256SUMS").write_text(
    "".join(
        f"{hashlib.sha256((OUT / f'{name}.ttf').read_bytes()).hexdigest()}  {name}.ttf\n"
        for name in sorted(CUTS)
    )
)
