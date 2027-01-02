#!/usr/bin/env python3
"""Shorts thumbnail maker (same toon look as the video, because it is a real engine frame).

  python3 thumbnail.py <frame.jpg> "HOOK TEXT" out/thumbnail.jpg [--textless] [--color yellow|white|orange]

- Input: a 1080x1920 frame rendered by render.mjs (pick the funniest / most dramatic beat).
- Adds bold 2-3 word hook text at the TOP CENTER (thick black outline, auto-fit, max 3 lines),
  a light contrast/saturation lift and a soft top shade so the text always reads.
- Keeps the bottom ~22 % and the right ~14 % free of text (YouTube Shorts UI covers them).
- Writes JPG (and a PNG next to it). --textless skips the text.
Hindi / Devanagari text works when a Devanagari font is installed (Noto Sans Devanagari Bold is tried first).
"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter

W, H = 1080, 1920
COLORS = {"yellow": (255, 221, 0), "white": (255, 255, 255), "orange": (255, 140, 20)}

def has_devanagari(s):
    return any("\u0900" <= c <= "\u097f" for c in s)

def find_font(text):
    pats = []
    if has_devanagari(text):
        pats += ["**/NotoSansDevanagari*Bold*.ttf", "**/NotoSansDevanagari*.ttf", "**/Poppins-Bold.ttf", "**/Mukta*Bold*.ttf", "**/Hind*Bold*.ttf"]
    pats += ["**/Anton-Regular.ttf", "**/Bangers*.ttf", "**/Montserrat-Black.ttf", "**/Poppins-Black.ttf", "**/Poppins-ExtraBold.ttf", "**/Poppins-Bold.ttf", "**/DejaVuSans-Bold.ttf"]
    for p in pats:
        for root in ("/usr/share/fonts", os.path.expanduser("~/.fonts"), "/Library/Fonts", "C:/Windows/Fonts"):
            hits = glob.glob(os.path.join(root, p), recursive=True)
            if hits:
                return hits[0]
    return None

def wrap(draw, text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    lines.append(cur)
    return lines

def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    textless = "--textless" in sys.argv
    color = COLORS["yellow"]
    if "--color" in sys.argv:
        color = COLORS.get(sys.argv[sys.argv.index("--color") + 1], color)
        a = [x for x in a if x not in COLORS]
    src, text, out = a[0], (a[1] if len(a) > 2 else ""), a[-1]
    im = Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    im = ImageEnhance.Color(im).enhance(1.12)
    if not textless and text.strip():
        shade = Image.new("L", (W, H), 0)
        sd = ImageDraw.Draw(shade)
        for y in range(0, 620):
            sd.line([(0, y), (W, y)], fill=int(95 * (1 - y / 620)))
        im = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), im, shade)
        d = ImageDraw.Draw(im)
        fpath = find_font(text)
        text = text.upper() if not has_devanagari(text) else text
        maxw, maxh = int(W * 0.84), 520
        size = 220
        while size > 70:
            font = ImageFont.truetype(fpath, size) if fpath else ImageFont.load_default()
            lines = wrap(d, text, font, maxw)
            lh = int(size * 1.12)
            if len(lines) <= 3 and len(lines) * lh <= maxh and all(d.textlength(l, font=font) <= maxw for l in lines):
                break
            size -= 6
        stroke = max(8, size // 12)
        y = 110
        for l in lines:
            w = d.textlength(l, font=font)
            x = (W - w) / 2
            d.text((x + 6, y + 8), l, font=font, fill=(0, 0, 0), stroke_width=stroke, stroke_fill=(0, 0, 0))
            d.text((x, y), l, font=font, fill=color, stroke_width=stroke, stroke_fill=(10, 10, 14))
            y += lh
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    im.save(out, quality=95)
    im.save(os.path.splitext(out)[0] + ".png")
    print("wrote", out, "and .png", im.size)

main()
