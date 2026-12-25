# -*- coding: utf-8 -*-
"""دفعة ٢: تيل كحلي/ذهبي من غير أي كتابة — أيقونة دهبية في النص."""
import io, json, os, sys
import cairosvg
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons5 as icons3

S = 1200; K = 2; W = S * K
NAVY_TOP = (19, 60, 78); NAVY_BOT = (4, 18, 27); GOLD = (217, 165, 20)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out4")

def s(v): return int(round(v * K))
def mix(c, d, t): return tuple(int(round(c[i] + (d[i] - c[i]) * t)) for i in range(3))

def vgrad(w, h, a, b):
    col = Image.new("RGB", (1, h)); px = col.load()
    for y in range(h): px[0, y] = mix(a, b, y / max(1, h - 1))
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
    # هالة دهبية خفيفة ورا الأيقونة
    halo = Image.new("L", (W, W), 0)
    ImageDraw.Draw(halo).ellipse([s(220), s(220), s(980), s(980)], fill=26)
    halo = halo.filter(ImageFilter.GaussianBlur(s(120)))
    card = Image.composite(Image.new("RGBA", (W, W), GOLD + (255,)), card, halo)
    ov = Image.new("RGBA", (W, W), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.rounded_rectangle([s(34), s(34), s(S - 34), s(S - 34)], radius=s(206),
                         outline=GOLD + (120,), width=s(5))
    card.alpha_composite(ov)
    card.putalpha(rounded_mask(W, W, s(222)))
    return card

def render(icon_key, box=700):
    im = make_card()
    png = cairosvg.svg2png(bytestring=icons3.icon_svg(icon_key).encode(),
                           output_width=s(box), output_height=s(box))
    ic = Image.open(io.BytesIO(png)).convert("RGBA")
    im.alpha_composite(ic, (s(600) - ic.width // 2, s(600) - ic.height // 2))
    return im.convert("RGB").resize((S, S), Image.LANCZOS)

def main():
    ps = json.load(open(os.path.join(HERE, "products4.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    for p in ps:
        im = render(p["icon"])
        slug = "tile4-" + p["id"][:8]
        im.save(os.path.join(OUT, slug + ".webp"), quality=86, method=6)
        print("ok", slug, p["name"])
    print("done", len(ps))

if __name__ == "__main__":
    main()
