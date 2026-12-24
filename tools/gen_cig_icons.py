#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
مولّد أيقونات السجاير — متجر بشري ماركت
=====================================
كل الأيقونات مرسومة بالكود (Pillow) — مفيش أي توليد AI، عشان الحروف تطلع مظبوطة 100%.

الفكرة:
  علبة مجسّمة (وش أمامي + وش فوق + وش جانب) بإضاءة واحدة وظل ناعم وأرضية خفيفة،
  على خلفية كحلي #061B29 بإطار ذهبي رفيع (هوية المحل)، ومقاس واحد لكل الأيقونات 512×512.

التشغيل:
  python3 tools/gen_cig_icons.py [مجلد الخروج]
الافتراضي: images/products

الملف ده هو المصدر — أي تعديل في الشكل بيتعمل هنا ويتولّد من جديد.
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

# ---------------------------------------------------------------- إعدادات عامة
S = 512                      # المقاس النهائي للأيقونة
K = 3                        # معامل التكبير وقت الرسم (تنعيم الحروف والحواف)
W = S * K

NAVY_TOP = (19, 60, 78)      # كحلي فاتح شوية (نور من فوق)
NAVY_BOT = (4, 18, 27)       # كحلي غامق
GOLD = (217, 165, 20)        # #D9A514
CREAM = (248, 247, 242)      # #F8F7F2

FDIR = "/usr/share/fonts/truetype/noto"
DDIR = "/usr/share/fonts/truetype/dejavu"


def nf(name):
    return os.path.join(FDIR, name)


F_WORD = nf("NotoSans-CondensedBold.ttf")        # أسماء العلب
F_WORD_BLACK = nf("NotoSans-CondensedBlack.ttf")
F_SERIF = os.path.join(DDIR, "DejaVuSerif-Bold.ttf")   # دافيدوف
F_SMALL = nf("NotoSans-SemiBold.ttf")


# ---------------------------------------------------------------- مساعدات
def s(v):
    """تحويل إحداثيات التصميم (512) لإحداثيات الرسم (2048)."""
    return int(round(v * K))


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(c, d, t):
    """خلط لونين: t=0 → c، t=1 → d."""
    return tuple(int(round(c[i] + (d[i] - c[i]) * t)) for i in range(3))


def lighten(c, t):
    return mix(c, (255, 255, 255), t)


def darken(c, t):
    return mix(c, (0, 0, 0), t)


def lum(c):
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255.0


def vgrad(w, h, top, bottom):
    """تدرّج رأسي."""
    col = Image.new("RGB", (1, h))
    px = col.load()
    for y in range(h):
        px[0, y] = mix(top, bottom, y / max(1, h - 1))
    return col.resize((w, h), Image.BILINEAR)


def rounded_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=r, fill=255)
    return m


def layer():
    return Image.new("RGBA", (W, W), (0, 0, 0, 0))


def poly_mask(pts, size=(W, W)):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


def paste_grad_into_poly(img, pts, top, bottom, a_top, a_bottom):
    """تدرّج شفاف جوّه مضلّع (إضاءة على الأوش)."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, y0 = int(min(xs)), int(min(ys))
    x1, y1 = int(max(xs)) + 1, int(max(ys)) + 1
    w, h = x1 - x0, y1 - y0
    if w <= 0 or h <= 0:
        return
    col = Image.new("RGBA", (1, h))
    cp = col.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = mix(top, bottom, t)
        cp[0, y] = (c[0], c[1], c[2], int(round(a_top + (a_bottom - a_top) * t)))
    grad = col.resize((w, h), Image.NEAREST)
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon([(p[0] - x0, p[1] - y0) for p in pts], fill=255)
    grad.putalpha(Image.composite(grad.getchannel("A"), Image.new("L", (w, h), 0), m))
    img.alpha_composite(grad, (x0, y0))


def paste_hgrad_into_poly(img, pts, color, a_left, a_right):
    """تدرّج أفقي شفاف جوّه مضلّع (تظليل حرف / عمق)."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, y0 = int(min(xs)), int(min(ys))
    x1, y1 = int(max(xs)) + 1, int(max(ys)) + 1
    w, h = x1 - x0, y1 - y0
    if w <= 0 or h <= 0:
        return
    row = Image.new("RGBA", (w, 1))
    rp = row.load()
    for x in range(w):
        t = x / max(1, w - 1)
        rp[x, 0] = (color[0], color[1], color[2], int(round(a_left + (a_right - a_left) * t)))
    grad = row.resize((w, h), Image.NEAREST)
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).polygon([(p[0] - x0, p[1] - y0) for p in pts], fill=255)
    grad.putalpha(Image.composite(grad.getchannel("A"), Image.new("L", (w, h), 0), m))
    img.alpha_composite(grad, (x0, y0))


def fit_font(text, path, max_w, max_h, tracking_em=0.0, start=400):
    """أكبر حجم خط يخلّي النص جوّه العرض والارتفاع."""
    size = s(start)
    while size > 8:
        f = ImageFont.truetype(path, size)
        tr = tracking_em * size
        w = sum(f.getlength(ch) for ch in text) + tr * max(0, len(text) - 1)
        asc, desc = f.getmetrics()
        h = asc + desc
        if w <= max_w and h <= max_h:
            return f
        size -= max(1, size // 40)
    return ImageFont.truetype(path, 8)


def tracked(draw, cx, cy, text, font, fill, tracking_em=0.0):
    """نص بمسافات بين الحروف، متوسّط أفقياً على cx، ومنتصف الارتفاع على cy."""
    tr = tracking_em * font.size
    widths = [font.getlength(ch) for ch in text]
    total = sum(widths) + tr * max(0, len(text) - 1)
    x = cx - total / 2.0
    for ch, w in zip(text, widths):
        draw.text((x, cy), ch, font=font, fill=fill, anchor="lm")
        x += w + tr


# ---------------------------------------------------------------- الخلفية
def make_card():
    """مربّع كحلي بحواف مدوّرة + إطار ذهبي رفيع + نور خفيف من فوق."""
    card = vgrad(W, W, NAVY_TOP, NAVY_BOT).convert("RGBA")

    # نور ناعم من فوق (بيخلي الخلفية مش مسطحة)
    glow = Image.new("L", (W, W), 0)
    ImageDraw.Draw(glow).ellipse([s(-60), s(-150), s(572), s(320)], fill=52)
    glow = glow.filter(ImageFilter.GaussianBlur(s(70)))
    card = Image.composite(Image.new("RGBA", (W, W), (86, 150, 176, 255)), card, glow)

    # إطار ذهبي رفيع
    ov = layer()
    od = ImageDraw.Draw(ov)
    od.rounded_rectangle([s(15), s(15), s(S - 15), s(S - 15)], radius=s(88),
                         outline=GOLD + (128,), width=s(2.2))
    card.alpha_composite(ov)

    card.putalpha(rounded_mask(W, W, s(96)))
    return card


# ---------------------------------------------------------------- العلبة
class Pack:
    """علبة مجسّمة: وش أمامي مستطيل + وش فوق + وش جانب."""

    def __init__(self, x0, y0, x1, y1, dx, dy):
        self.x0, self.y0, self.x1, self.y1 = x0, y0, x1, y1
        self.dx, self.dy = dx, dy

    # إحداثيات
    def front(self):
        return [(s(self.x0), s(self.y0)), (s(self.x1), s(self.y0)),
                (s(self.x1), s(self.y1)), (s(self.x0), s(self.y1))]

    def top(self):
        return [(s(self.x0), s(self.y0)), (s(self.x0 + self.dx), s(self.y0 + self.dy)),
                (s(self.x1 + self.dx), s(self.y0 + self.dy)), (s(self.x1), s(self.y0))]

    def side(self):
        return [(s(self.x1), s(self.y0)), (s(self.x1 + self.dx), s(self.y0 + self.dy)),
                (s(self.x1 + self.dx), s(self.y1 + self.dy)), (s(self.x1), s(self.y1))]

    def silhouette(self):
        return [(s(self.x0), s(self.y0)), (s(self.x0 + self.dx), s(self.y0 + self.dy)),
                (s(self.x1 + self.dx), s(self.y0 + self.dy)),
                (s(self.x1 + self.dx), s(self.y1 + self.dy)),
                (s(self.x1), s(self.y1)), (s(self.x0), s(self.y1))]

    # تحويل نقطة من 0..1 على الوش الأمامي لإحداثيات الصورة
    def p(self, u, v):
        return (s(self.x0 + (self.x1 - self.x0) * u),
                s(self.y0 + (self.y1 - self.y0) * v))

    @property
    def fw(self):
        return s(self.x1 - self.x0)

    @property
    def fh(self):
        return s(self.y1 - self.y0)


def draw_shadow(img, pack):
    """ظل ناعم تحت العلبة + أرضية نور خفيفة."""
    # أرضية: بيضاوي دافي مبلور
    floor = layer()
    fd = ImageDraw.Draw(floor)
    cy = pack.y1 + 26
    fd.ellipse([s(pack.x0 - 34), s(cy - 24), s(pack.x1 + pack.dx + 34), s(cy + 24)],
               fill=(233, 214, 165, 60))
    floor = floor.filter(ImageFilter.GaussianBlur(s(20)))
    img.alpha_composite(floor)

    # ظل العلبة نفسها
    sh = Image.new("L", (W, W), 0)
    ImageDraw.Draw(sh).polygon([(x, y + s(16)) for x, y in pack.silhouette()], fill=255)
    sh = sh.filter(ImageFilter.GaussianBlur(s(13)))
    shadow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    shadow.putalpha(sh.point(lambda v: int(v * 0.46)))
    img.alpha_composite(shadow)


def draw_box(img, pack, base):
    """أوش العلبة الثلاثة بإضاءة واحدة: فوق أفتح، جانب أغمق."""
    d = ImageDraw.Draw(img)
    # الوش الأمامي
    d.polygon(pack.front(), fill=base + (255,))
    # فوق
    d.polygon(pack.top(), fill=lighten(base, 0.12) + (255,))
    # جانب
    d.polygon(pack.side(), fill=darken(base, 0.34) + (255,))

    # تدرّج خفيف على الوش الأمامي (نور من فوق لتحت)
    paste_grad_into_poly(img, pack.front(), (255, 255, 255), (0, 0, 0), 34, 30)
    # الوش العلوي: نور على الحد الأمامي وغمقان ناحية الورا
    tp = pack.top()   # A(قدّام شمال) B(ورا شمال) C(ورا يمين) D(قدّام يمين)
    paste_grad_into_poly(img, [tp[0], tp[1], tp[2], tp[3]],
                         (255, 255, 255), (255, 255, 255), 30, 0)
    # تدرّج على الجانب
    paste_grad_into_poly(img, pack.side(), (255, 255, 255), (0, 0, 0), 8, 26)
    # ظل ناعم جداً عند حرف الشمال (عمق بسيط)
    paste_hgrad_into_poly(img, [(pack.p(0, 0)[0], pack.p(0, 0)[1]),
                                (pack.p(0.30, 0)[0], pack.p(0.30, 0)[1]),
                                (pack.p(0.30, 1)[0], pack.p(0.30, 1)[1]),
                                (pack.p(0, 1)[0], pack.p(0, 1)[1])],
                          (0, 0, 0), 26, 0)
    # ظل خفيف عند قاع الوش
    paste_grad_into_poly(img, [(pack.p(0, 0.80)[0], pack.p(0, 0.80)[1]),
                               (pack.p(1, 0.80)[0], pack.p(1, 0.80)[1]),
                               (pack.p(1, 1)[0], pack.p(1, 1)[1]),
                               (pack.p(0, 1)[0], pack.p(0, 1)[1])],
                         (0, 0, 0), (0, 0, 0), 0, 30)


def draw_sheen(img, pack):
    """لمعة سيلوفان خفيفة على الوش الأمامي — شريط مائل شفاف."""
    ov = layer()
    d = ImageDraw.Draw(ov)
    x0, y0 = pack.x0, pack.y0
    w = pack.x1 - pack.x0
    d.polygon([(s(x0 + w * 0.10), s(pack.y0)), (s(x0 + w * 0.34), s(pack.y0)),
               (s(x0 + w * 0.16), s(pack.y1)), (s(x0 - w * 0.02), s(pack.y1))],
              fill=(255, 255, 255, 16))
    m = poly_mask(pack.front(), (W, W))
    ov.putalpha(Image.composite(ov.getchannel("A"), Image.new("L", (W, W), 0), m))
    img.alpha_composite(ov)


def draw_pack(img, spec):
    """يرسم علبة سجاير كاملة حسب مواصفات الصنف."""
    pack = Pack(*spec["geom"])
    base = hexc(spec["pack"])
    accent = hexc(spec["accent"])
    draw_shadow(img, pack)
    draw_box(img, pack, base)
    draw_sheen(img, pack)

    d = ImageDraw.Draw(img)

    # خط الغطا (فتحة العلبة) + حرف ناعم على الجانب
    lid = 0.115
    y = pack.p(0, lid)[1]
    d.line([pack.p(0, lid), pack.p(1, lid)], fill=darken(base, 0.30) + (110,), width=s(1.6))
    d.line([(pack.p(1, lid)[0], y), (s(pack.x1 + pack.dx), y + s(pack.dy))],
           fill=darken(base, 0.42) + (90,), width=s(1.4))

    # خط غطا تاني على الوش العلوي (عمق)
    d.line([(pack.p(0.0, 0.0)[0] + s(pack.dx * 0.42), pack.p(0.0, 0.0)[1] + s(pack.dy * 0.42)),
            (pack.p(1.0, 0.0)[0] + s(pack.dx * 0.42), pack.p(1.0, 0.0)[1] + s(pack.dy * 0.42))],
           fill=darken(base, 0.20) + (90,), width=s(1.4))

    # حدّ أعلى الوش (خط نور) + حدّ شمال رفيع
    d.line([pack.p(0, 0.002), pack.p(1, 0.002)], fill=(255, 255, 255, 80), width=s(1.6))
    d.line([pack.p(0.001, 0), pack.p(0.001, 1)], fill=(255, 255, 255, 32), width=s(1.2))

    # ===== الشريط الملوّن =====
    v1, v2 = spec.get("band", (0.375, 0.705))
    if spec.get("band_fill", True):
        p1, p2 = pack.p(0, v1), pack.p(0, v2)
        d.rectangle([p1, (pack.p(1, v2)[0], p2[1])], fill=accent + (255,))
        # خطوط الشريط: نور فوق وغامق تحت
        d.line([pack.p(0, v1), pack.p(1, v1)], fill=lighten(accent, 0.30) + (120,), width=s(1.4))
        d.line([pack.p(0, v2), pack.p(1, v2)], fill=darken(accent, 0.30) + (120,), width=s(1.4))
    else:
        # شريط بلون العلبة نفسه (زي مالبورو أبيض) — بس خطّين رفيعين
        for vv in (v1, v2):
            d.line([pack.p(0, vv), pack.p(1, vv)], fill=accent + (230,), width=s(2.0))

    # ===== اسم الماركة =====
    ink = (255, 255, 255) if lum(accent) < 0.62 else (26, 30, 36)
    if not spec.get("band_fill", True):
        ink = accent if lum(base) > 0.62 else (255, 255, 255)
    ink = hexc(spec["ink"]) if spec.get("ink") else ink

    fpath = F_SERIF if spec.get("serif") else F_WORD
    band_h = (v2 - v1) * pack.fh
    font = fit_font(spec["brand"], fpath, int(pack.fw * spec.get("fit", 0.90)),
                    int(band_h * 0.84), tracking_em=spec.get("tracking", 0.02))
    cy = (pack.p(0, v1)[1] + pack.p(0, v2)[1]) // 2
    tracked(d, pack.p(0.5, 0)[0], cy, spec["brand"], font, ink + (255,),
            tracking_em=spec.get("tracking", 0.02))

    # ===== اسم النوع (أحمر / أزرق / ...) =====
    if spec.get("variant"):
        vv = spec.get("variant_v", 0.80)
        small_ink = ink if not spec.get("variant_ink") else hexc(spec["variant_ink"])
        if not spec.get("band_fill", True):
            small_ink = accent
        if lum(base) > 0.66 and not spec.get("variant_ink"):
            small_ink = accent if lum(accent) < 0.6 else darken(base, 0.55)
        f2 = fit_font(spec["variant"], F_SMALL, int(pack.fw * 0.70), int(pack.fh * 0.105),
                      tracking_em=0.12)
        tracked(d, pack.p(0.5, 0)[0], pack.p(0, vv)[1], spec["variant"], f2,
                small_ink + (255,), tracking_em=0.12)

    # ===== خط سفلي رفيع =====
    d.line([pack.p(0, 0.995), pack.p(1, 0.995)], fill=darken(base, 0.45) + (120,), width=s(1.6))

    # حدّ الجانب الأيمن (تأكيد الحرف)
    d.line([pack.p(1, 0), pack.p(1, 1)], fill=darken(base, 0.28) + (90,), width=s(1.2))


def draw_device(img, spec):
    """جهاز IQOS: جراب غامق بشريط ذهبي + الهولدر واقف جنبه على الأرضية."""
    pack = Pack(*spec["geom"])
    base = hexc(spec["pack"])
    accent = hexc(spec["accent"])
    draw_shadow(img, pack)
    draw_box(img, pack, base)
    draw_sheen(img, pack)
    d = ImageDraw.Draw(img)

    # خط الغطا
    d.line([pack.p(0.05, 0.175), pack.p(0.95, 0.175)], fill=(255, 255, 255, 50), width=s(1.4))

    # شريط ذهبي + IQOS
    v1, v2 = spec.get("band", (0.40, 0.56))
    d.rectangle([pack.p(0.0, v1), pack.p(1.0, v2)], fill=accent + (255,))
    d.line([pack.p(0, v1), pack.p(1, v1)], fill=lighten(accent, 0.30) + (120,), width=s(1.2))
    d.line([pack.p(0, v2), pack.p(1, v2)], fill=darken(accent, 0.30) + (120,), width=s(1.2))
    f = fit_font("IQOS", F_WORD_BLACK, int(pack.fw * 0.62), int((v2 - v1) * pack.fh * 0.70),
                 tracking_em=0.06)
    tracked(d, pack.p(0.5, 0)[0], (pack.p(0, v1)[1] + pack.p(0, v2)[1]) // 2, "IQOS", f,
            (26, 28, 32, 255), tracking_em=0.06)

    # اسم الموديل تحت الشريط
    f2 = fit_font(spec["variant"], F_SMALL, int(pack.fw * 0.86), int(pack.fh * 0.080),
                  tracking_em=0.12)
    tracked(d, pack.p(0.5, 0)[0], pack.p(0, 0.70)[1], spec["variant"], f2, CREAM + (255,),
            tracking_em=0.12)

    # نقطة نور صغيرة تحت (تفصيلة جهاز)
    d.ellipse([pack.p(0.5, 0.86)[0] - s(3.5), pack.p(0.5, 0.86)[1] - s(3.5),
               pack.p(0.5, 0.86)[0] + s(3.5), pack.p(0.5, 0.86)[1] + s(3.5)],
              fill=GOLD + (210,))

    # ===== الهولدر: عصاية واقفة جنب الجراب =====
    sx0, sx1 = pack.x1 + 26, pack.x1 + 50
    sy0, sy1 = pack.y1 - 190, pack.y1 + 6
    shp = Image.new("L", (W, W), 0)
    ImageDraw.Draw(shp).rounded_rectangle([s(sx0 - 2), s(sy0 + 6), s(sx1 + 6), s(sy1 + 10)],
                                          radius=s(12), fill=255)
    shp = shp.filter(ImageFilter.GaussianBlur(s(8)))
    sh = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sh.putalpha(shp.point(lambda v: int(v * 0.36)))
    img.alpha_composite(sh)

    ov = layer()
    od = ImageDraw.Draw(ov)
    od.rounded_rectangle([s(sx0), s(sy0), s(sx1), s(sy1)], radius=s(10),
                         fill=darken(base, 0.06) + (255,))
    # كاب علوي معدني + حلقة ذهبية
    od.rounded_rectangle([s(sx0), s(sy0), s(sx1), s(sy0 + 18)], radius=s(9),
                         fill=(112, 118, 130, 255))
    od.rectangle([s(sx0), s(sy0 + 10), s(sx1), s(sy0 + 18)], fill=(112, 118, 130, 255))
    od.rectangle([s(sx0), s(sy0 + 24), s(sx1), s(sy0 + 30)], fill=GOLD + (230,))
    # لمعة طولية
    od.line([s(sx0 + 6), s(sy0 + 40), s(sx0 + 6), s(sy1 - 10)], fill=(255, 255, 255, 55),
            width=s(2.5))
    od.rounded_rectangle([s(sx0), s(sy0), s(sx1), s(sy1)], radius=s(10),
                         outline=GOLD + (80,), width=s(1.2))
    img.alpha_composite(ov)


def draw_slim(img, spec):
    """علبة TEREA الرفيعة: جسم فاتح + شريط لون النوع + اسم TEREA فوق."""
    pack = Pack(*spec["geom"])
    base = hexc(spec["pack"])
    accent = hexc(spec["accent"])
    draw_shadow(img, pack)
    draw_box(img, pack, base)
    draw_sheen(img, pack)
    d = ImageDraw.Draw(img)

    # خط الغطا
    d.line([pack.p(0, 0.10), pack.p(1, 0.10)], fill=darken(base, 0.22) + (110,), width=s(1.4))
    d.line([pack.p(0, 0.0), pack.p(1, 0.0)], fill=(255, 255, 255, 70), width=s(1.4))

    # TEREA فوق
    f = fit_font("TEREA", F_WORD, int(pack.fw * 0.88), int(pack.fh * 0.115), tracking_em=0.07)
    tracked(d, pack.p(0.5, 0)[0], pack.p(0, 0.235)[1], "TEREA", f,
            darken(base, 0.80) + (255,), tracking_em=0.07)
    f1 = fit_font("IQOS ILUMA", F_SMALL, int(pack.fw * 0.54), int(pack.fh * 0.040),
                  tracking_em=0.18)
    tracked(d, pack.p(0.5, 0)[0], pack.p(0, 0.315)[1], "IQOS ILUMA", f1,
            darken(base, 0.55) + (200,), tracking_em=0.20)

    # شريط اللون
    v1, v2 = spec.get("band", (0.455, 0.685))
    d.rectangle([pack.p(0.0, v1), pack.p(1.0, v2)], fill=accent + (255,))
    d.line([pack.p(0, v1), pack.p(1, v1)], fill=lighten(accent, 0.32) + (120,), width=s(1.2))
    d.line([pack.p(0, v2), pack.p(1, v2)], fill=darken(accent, 0.32) + (120,), width=s(1.2))

    ink = (255, 255, 255) if lum(accent) < 0.62 else (24, 26, 30)
    f2 = fit_font(spec["variant"], F_SMALL, int(pack.fw * 0.90), int((v2 - v1) * pack.fh * 0.56),
                  tracking_em=0.09)
    tracked(d, pack.p(0.5, 0)[0], (pack.p(0, v1)[1] + pack.p(0, v2)[1]) // 2,
            spec["variant"], f2, ink + (255,), tracking_em=0.10)

    d.line([pack.p(0, 0.995), pack.p(1, 0.995)], fill=darken(base, 0.40) + (120,), width=s(1.4))
    d.line([pack.p(1, 0), pack.p(1, 1)], fill=darken(base, 0.24) + (90,), width=s(1.2))


# ---------------------------------------------------------------- المواصفات
# ترتيب الأصناف زي ترتيبها في التاب (sort)، والملف p-315...p-347.
# geom = (x0, y0, x1, y1, dx, dy)
PACK_GEOM = (138, 112, 312, 392, 52, -34)
SLIM_GEOM = (156, 100, 300, 398, 42, -28)
DEV_GEOM = (130, 104, 290, 398, 48, -32)

SPECS = [
    # ---- ونيستون
    dict(brand="WINSTON", variant="RED", pack="#F4F1E8", accent="#C8102E", geom=PACK_GEOM),
    dict(brand="WINSTON", variant="BLUE", pack="#F4F1E8", accent="#14468F", geom=PACK_GEOM),
    # ---- L&M
    dict(brand="L&M", variant="RED", pack="#F7F4EC", accent="#D0212F", geom=PACK_GEOM, tracking=0.04),
    dict(brand="L&M", variant="WHITE", pack="#FBFAF6", accent="#C9CCD3", geom=PACK_GEOM, tracking=0.04),
    dict(brand="L&M", variant="BLUE", pack="#F7F4EC", accent="#14539E", geom=PACK_GEOM, tracking=0.04),
    # ---- مالبورو
    dict(brand="Marlboro", variant="WHITE", pack="#FAF8F2", accent="#ECE7DC", ink="#C8102E",
         geom=PACK_GEOM, variant_ink="#C8102E", fit=0.94),
    # ---- ميرت
    dict(brand="MERIT", variant="BLUE", pack="#F6F3EA", accent="#14539E", geom=PACK_GEOM),
    dict(brand="MERIT", variant="YELLOW", pack="#F6F3EA", accent="#E8B32A", geom=PACK_GEOM),
    # ---- كامل
    dict(brand="CAMEL", variant="YELLOW", pack="#EFBE2E", accent="#12395F", ink="#F8F7F2",
         geom=PACK_GEOM, variant_ink="#F8F7F2"),
    dict(brand="CAMEL", variant="BLUE", pack="#2A5C9E", accent="#0E2B4A", ink="#F8F7F2",
         geom=PACK_GEOM, variant_ink="#F8F7F2"),
    # ---- دافيدوف
    dict(brand="Davidoff", variant="GOLD", pack="#C9A24B", accent="#F7F2E4", ink="#3A2E17",
         geom=PACK_GEOM, serif=True, variant_ink="#3A2E17", fit=0.90),
    dict(brand="Davidoff", variant="CLASSIC", pack="#8C1D2A", accent="#F2EADA", ink="#7A1522",
         geom=PACK_GEOM, serif=True, fit=0.90),
    dict(brand="Davidoff", variant="WHITE", pack="#F7F4EC", accent="#C9A24B", ink="#FFFFFF",
         geom=PACK_GEOM, serif=True, fit=0.90),
    dict(brand="Davidoff", variant="NEW RED", pack="#B81E2C", accent="#F5F1E6", ink="#A01622",
         geom=PACK_GEOM, serif=True, fit=0.90),
    dict(brand="Davidoff", variant="NEW BLUE", pack="#1D3F72", accent="#F5F1E6", ink="#1D3F72",
         geom=PACK_GEOM, serif=True, fit=0.90),
    # ---- تايم
    dict(brand="TIME", variant="RED", pack="#F5F2E9", accent="#C8102E", geom=PACK_GEOM),
    dict(brand="TIME", variant="BLUE", pack="#F5F2E9", accent="#14539E", geom=PACK_GEOM),
    dict(brand="TIME", variant="WHITE", pack="#FBFAF6", accent="#D2D5DB", geom=PACK_GEOM),
    # ---- تارجت
    dict(brand="TARGET", variant="RED", pack="#F5F2E9", accent="#C8102E", geom=PACK_GEOM),
    dict(brand="TARGET", variant="BLUE", pack="#F5F2E9", accent="#14539E", geom=PACK_GEOM),
    dict(brand="TARGET", variant="WHITE", pack="#FBFAF6", accent="#D2D5DB", geom=PACK_GEOM),
    # ---- TEREA
    dict(brand="TEREA", variant="TURQUOISE", pack="#F1EFEA", accent="#17A2A8", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="SILVER", pack="#F1EFEA", accent="#B9BFC7", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="SIENNA", pack="#F1EFEA", accent="#8E4B33", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="AMBER", pack="#F1EFEA", accent="#C98A2E", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="ARBOR PEARL", pack="#F1EFEA", accent="#7E8E76", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="PURPLE WAVE", pack="#F1EFEA", accent="#6B4A8F", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="RUSSET", pack="#F1EFEA", accent="#8C3A2A", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="SUN PEARL", pack="#F1EFEA", accent="#D9A94A", geom=SLIM_GEOM),
    dict(brand="TEREA", variant="IQOS ILUMA", pack="#F1EFEA", accent="#3C4650", geom=SLIM_GEOM),
    # ---- أجهزة IQOS
    dict(brand="IQOS", variant="ILUMA", pack="#2F333C", accent="#C9A24B", geom=DEV_GEOM, device=True),
    dict(brand="IQOS", variant="ILUMA i", pack="#2F333C", accent="#C9A24B", geom=DEV_GEOM, device=True),
    dict(brand="IQOS", variant="ILUMA i ONE", pack="#2F333C", accent="#C9A24B", geom=DEV_GEOM, device=True),
]

FIRST = 315   # أول رقم ملف — p-315


def build(spec):
    img = make_card()
    if spec.get("device"):
        draw_device(img, spec)
    elif spec["geom"] is SLIM_GEOM:
        draw_slim(img, spec)
    else:
        draw_pack(img, spec)
    return img.resize((S, S), Image.LANCZOS)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "images", "products")
    os.makedirs(out, exist_ok=True)
    for i, spec in enumerate(SPECS):
        name = "p-%d" % (FIRST + i)
        img = build(spec)
        img.save(os.path.join(out, name + ".webp"), "WEBP", quality=90, method=4)
        print(name, spec["brand"], spec["variant"])
    print("تم: %d أيقونة → %s" % (len(SPECS), out))


if __name__ == "__main__":
    main()
