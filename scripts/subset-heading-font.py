"""Regenerate the two Space Grotesk faces from the original heading font.

Run with FontTools and its Brotli extension in the same Python environment.
The core contains every code point in the site's Space Grotesk heading; the
extended face keeps the original font's other characters for future copy.
"""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "fonts/source/space-grotesk-500-heading.woff2"
OUTPUT = ROOT / "static/fonts"
HEADING = "Hvað er í bíó?"

available = set(TTFont(SOURCE).getBestCmap())
core = {ord(character) for character in HEADING}
assert core <= available

for suffix, characters in (("core", core), ("extended", available - core)):
    options = subset.Options()
    # Keep the source font's shaping and positioning for the retained glyphs.
    options.layout_features = ["*"]
    options.flavor = "woff2"
    font = TTFont(SOURCE)
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=characters)
    sub.subset(font)
    font.save(OUTPUT / f"space-grotesk-500-heading-{suffix}.woff2")
