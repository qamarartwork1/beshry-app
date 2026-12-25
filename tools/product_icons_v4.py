# -*- coding: utf-8 -*-
"""دفعة ٤: شوربة لسان عصفور + زجاجة فودا — نفس لغة الدفعة ٣."""
import icons4 as H4
from icons2 import rr, el, poly, bowl, dots, P

# شوربة لسان عصفور: طبق شوربة + حبوب لسان العصفور على الحافة + بخار
ORZO_SOUP = (P(bowl(3.4, 20.6, 13.2, 6.9),
               el(6.0, 11.9, 1.20, 0.88), el(8.7, 11.3, 1.30, 0.95),
               el(11.4, 11.9, 1.20, 0.88), el(14.1, 11.3, 1.30, 0.95),
               el(16.8, 11.9, 1.10, 0.82))
             + '<path d="M9.2 8.4 c1.5-1.5 .2-2.6-.4-3.9 M14.6 8.4 c1.5-1.5 .2-2.6-.4-3.9" '
               'stroke="#D9A514" stroke-width="0.85" stroke-linecap="round" fill="none"/>')

# زجاجة فودا: زجاجة طويلة رفيعة بغطا صغير وملصق معيّن
VODKA = P(rr(10.0, 1.3, 4.0, 1.6, 0.5),
          poly([(10.0, 2.9), (14.0, 2.9), (14.3, 7.1), (9.7, 7.1)]),
          rr(7.5, 6.8, 9.0, 15.0, 1.7),
          rr(8.9, 10.4, 6.2, 6.6, 0.4),
          poly([(12.0, 11.6), (13.7, 13.7), (12.0, 15.9), (10.3, 13.7)]))

ICONS = dict(H4.ICONS)
ICONS.update({"orzo_soup": ORZO_SOUP, "vodka_bottle": VODKA})


def icon_svg(key):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">%s</svg>'
            % ICONS[key])
