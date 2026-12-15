import sys, math
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
CLAIR = len(sys.argv) > 2 and sys.argv[2] == 'clair'   # version claire (fond blanc) pour le ticket imprimé
S = 1024; c = S // 2
ROUGE, ROUGE_F, JAUNE, JAUNE_F, BLANC, NOIR = '#c8102e', '#7a0a1c', '#ffcc00', '#e0a800', 'white', '#1b1b1b'
def F(size, italic=False):
    try: return ImageFont.truetype('arialbi.ttf' if italic else 'arialbd.ttf', size)
    except OSError: return ImageFont.load_default()
im = Image.new('RGBA', (S, S), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
if CLAIR:
    d.ellipse((6, 6, S-6, S-6), fill=BLANC, outline=ROUGE, width=26)
    d.ellipse((50, 50, S-50, S-50), outline=JAUNE_F, width=6)
else:
    d.ellipse((6, 6, S-6, S-6), fill=JAUNE)
    d.ellipse((38, 38, S-38, S-38), fill=ROUGE)
    d.ellipse((62, 62, S-62, S-62), outline=JAUNE, width=5)
# Sigle
d.text((c, 175), 'NNT', font=F(190, True), fill=ROUGE if CLAIR else JAUNE, anchor='mm', stroke_width=8, stroke_fill=ROUGE_F)

# --- Gros camion (semi-remorque, vue de côté, cabine à droite) ---
yb = 478                      # haut des roues / bas du châssis
# châssis
d.rectangle((180, yb-26, 850, yb-6), fill=NOIR)
# remorque (caisse)
d.rounded_rectangle((172, 262, 632, yb-26), 10, fill=BLANC, outline=ROUGE_F, width=6)
d.rectangle((178, 372, 626, 394), fill=ROUGE)
d.rectangle((178, 402, 626, 418), fill=JAUNE_F)
d.text((402, 318), 'NIE NIO', font=F(64, True), fill=ROUGE, anchor='mm')
# attelage
d.rectangle((632, yb-40, 662, yb-20), fill=NOIR)
# cabine
cab = [(658, yb-8), (658, 300), (676, 282), (790, 282), (812, 300), (848, 380), (856, 392), (856, yb-8)]
d.polygon(cab, fill=JAUNE)
d.line(cab + [cab[0]], fill=ROUGE_F, width=6)
d.polygon([(700, 302), (790, 302), (826, 376), (700, 376)], fill=NOIR)       # vitre
d.line((692, 392, 692, yb-16), fill=ROUGE_F, width=4)                       # porte
d.rectangle((662, 392, 852, 408), fill=ROUGE)                               # bande
d.ellipse((826, 414, 850, 438), fill=BLANC)                                 # phare
d.rectangle((842, yb-34, 864, yb-6), fill='#bdbdbd')                         # pare-choc
d.rectangle((644, 258, 656, 300), fill='#bdbdbd', outline=NOIR)             # pot d'échappement
# roues (2 essieux arrière + 1 avant)
for wx in (262, 368, 772):
    d.ellipse((wx-50, yb-50, wx+50, yb+50), fill=NOIR, outline=ROUGE_F, width=4)
    d.ellipse((wx-22, yb-22, wx+22, yb+22), fill='#bdbdbd')
# route
d.rectangle((140, yb+56, S-140, yb+64), fill=ROUGE_F if CLAIR else JAUNE)

# --- Enclume et marteau ---
ay = 585
anvil = [(330, ay), (650, ay), (650, ay+20), (720, ay+20), (690, ay+45), (610, ay+50), (585, ay+70), (585, ay+95),
         (630, ay+115), (630, ay+135), (390, ay+135), (390, ay+115), (435, ay+95), (435, ay+70), (410, ay+50), (330, ay+45), (300, ay+20)]
d.polygon(anvil, fill=JAUNE, outline=ROUGE_F, width=8 if CLAIR else 1)
# marteau incliné posé sur l'enclume
def rot(pts, ang, ox, oy):
    a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
    return [(ox + x*ca - y*sa, oy + x*sa + y*ca) for x, y in pts]
manche = rot([(0, -11), (230, -11), (230, 11), (0, 11)], 18, 545, ay-34)
tete = rot([(-30, -55), (30, -55), (30, 55), (-30, 55)], 18, 545, ay-34)
d.polygon(manche, fill=BLANC, outline=ROUGE_F, width=4 if CLAIR else 1)
d.polygon(tete, fill='#3a3a3a', outline=JAUNE)

# --- Nom ---
d.rounded_rectangle((110, 765, S-110, 855), 26, fill=BLANC, outline=ROUGE_F if CLAIR else None, width=6)
d.text((c, 810), 'NIE NIO TRANSPORT', font=F(68), fill=ROUGE_F if CLAIR else ROUGE, anchor='mm')
d.text((c, 893), 'Touba - Tamba - Kidira', font=F(42), fill=ROUGE_F if CLAIR else JAUNE, anchor='mm')
im.save(out)
