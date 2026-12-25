# -*- coding: utf-8 -*-
"""مولّد صور منتجات بشري الناقصة (٦٠ صنف) — تيلز كحلي/ذهبي بهوية المحل.

كل حاجة مرسومة بالكود: الخلفية والإطار والأيقونة (SVG) والاسم (خط Readex Pro
بتشكيل عربي صحيح). مفيش توليد AI ومفيش صور ماركات.

التشغيل:  python3 gen_tiles.py [--sheet]
"""
import io
import json
import os
import sys

import cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 1200          # المقاس النهائي
K = 2             # معامل التكبير وقت الرسم
W = S * K

NAVY_TOP = (19, 60, 78)
NAVY_BOT = (4, 18, 27)
GOLD = (217, 165, 20)
CREAM = (248, 247, 242)

FONT = "/tmp/readex-ar.ttf"
WEIGHT = 700

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")


def s(v):
    return int(round(v * K))


def mix(c, d, t):
    return tuple(int(round(c[i] + (d[i] - c[i]) * t)) for i in range(3))


def vgrad(w, h, a, b):
    col = Image.new("RGB", (1, h))
    px = col.load()
    for y in range(h):
        px[0, y] = mix(a, b, y / max(1, h - 1))
    return col.resize((w, h), Image.BILINEAR)


def rounded_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255)
    return m


def make_card():
    card = vgrad(W, W, NAVY_TOP, NAVY_BOT).convert("RGBA")
    glow = Image.new("L", (W, W), 0)
    ImageDraw.Draw(glow).ellipse([s(-160), s(-380), s(1360), s(760)], fill=50)
    glow = glow.filter(ImageFilter.GaussianBlur(s(170)))
    card = Image.composite(Image.new("RGBA", (W, W), (86, 150, 176, 255)), card, glow)
    ov = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.rounded_rectangle([s(34), s(34), s(S - 34), s(S - 34)], radius=s(206),
                         outline=GOLD + (120,), width=s(5))
    card.alpha_composite(ov)
    card.putalpha(rounded_mask(W, W, s(222)))
    return card


def font(size, weight=WEIGHT):
    f = ImageFont.truetype(FONT, size, layout_engine=ImageFont.Layout.RAQM)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def draw_rtl(draw, xy, text, f, fill, anchor="mm"):
    draw.text(xy, text, font=f, fill=fill, anchor=anchor, direction="rtl", language="ar")


DASH = "\u2014"


def dash_adv(f):
    return f.size * 1.15


def segs_of(text):
    return [x.strip() for x in text.split(DASH)]


def line_width(text, f):
    segs = segs_of(text)
    w = sum(f.getlength(x) for x in segs)
    return w + dash_adv(f) * (len(segs) - 1)


def draw_line(d, cx, cy, text, f, fill):
    """سطر عربي، والشرطة الطويلة بترسم خطاً بدل الحرف (الخط مافيهوش شرطة)."""
    segs = segs_of(text)
    xr = cx + line_width(text, f) / 2.0
    for i, seg in enumerate(segs):
        w = f.getlength(seg)
        d.text((xr - w / 2.0, cy), seg, font=f, fill=fill, anchor="mm",
               direction="rtl", language="ar")
        xr -= w
        if i < len(segs) - 1:
            adv = dash_adv(f)
            mid = xr - adv / 2.0
            th = max(2.0, f.size * 0.055)
            d.rectangle([mid - adv * 0.26, cy - th / 2, mid + adv * 0.26, cy + th / 2],
                        fill=fill)
            xr -= adv


def wrap(text, f, max_w):
    tokens = text.split()
    chunks, i = [], 0
    while i < len(tokens):
        tok = tokens[i]
        if tok == DASH and chunks:
            chunks[-1] += " " + DASH          # الشرطة تلزق بالكلمة اللي قبلها
        elif tok == DASH and not chunks:
            chunks.append(DASH)
        else:
            chunks.append(tok)
        i += 1
    lines, cur = [], ""
    for ch in chunks:
        t = (cur + " " + ch).strip()
        if line_width(t, f) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = ch
    if cur:
        lines.append(cur)
    # لو سطر خلص بشرطة، ننزّل الشرطة على أول السطر اللي بعده
    for j in range(len(lines) - 1):
        if lines[j].rstrip().endswith(DASH):
            lines[j] = lines[j].rstrip()[:-1].strip()
            lines[j + 1] = DASH + " " + lines[j + 1].lstrip()
    return lines


def fit_text(text, max_w, max_h, size_from=100, size_to=54, lh=1.36):
    for maxl, floor in ((1, 74), (2, 56), (3, 54)):
        size = size_from
        while size >= floor:
            f = font(s(size))
            lines = wrap(text, f, max_w)
            if len(lines) <= maxl and len(lines) * size * lh <= max_h:
                return f, lines, size * lh
            size -= 2
    f = font(s(size_to))
    return f, wrap(text, f, max_w)[:3], size_to * lh


def render(name, cat, sub, icon_key):
    im = make_card()
    # الأيقونة
    ibox = 470
    import icons2
    svg = icons2.icon_svg(icon_key)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=s(ibox), output_height=s(ibox))
    ic = Image.open(io.BytesIO(png)).convert("RGBA")
    im.alpha_composite(ic, (s(600) - ic.width // 2, s(455) - ic.height // 2))

    d = ImageDraw.Draw(im)

    # الاسم
    f, lines, lh = fit_text(name, 920, 252)
    total_h = lh * len(lines)
    y = s(930 - total_h / 2 + lh / 2)
    for ln in lines:
        draw_line(d, s(600), int(y), ln, f, CREAM + (255,))
        y += s(lh)

    # سطر القسم في الآخر
    label = cat if not sub else f"{cat} · {sub}"
    lf = font(s(38), 500)
    draw_rtl(d, (s(600), s(1102)), label, lf, GOLD + (235,))
    return im.convert("RGB").resize((S, S), Image.LANCZOS)


def main():
    products = json.load(open(os.path.join(HERE, "products.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    made = []
    for p in products:
        im = render(p["name"], p["cat"], p["sub"], p["icon"])
        slug = "tile-" + p["id"][:8]
        im.save(os.path.join(OUT, slug + ".png"))
        im.save(os.path.join(OUT, slug + ".webp"), quality=86, method=6)
        made.append((p["name"], slug))
        print("ok", slug, p["name"])
    print("done", len(made))


if __name__ == "__main__":
    main()
