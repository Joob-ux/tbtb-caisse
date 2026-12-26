"""Logo de Soleil Transport (S.T) : soleil levant, route, nom.
   python dessin-logo-soleil.py logo.png"""
import sys, math
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
S = 1024; c = S // 2
BLEU, BLEU_F, JAUNE, ORANGE, BLANC = '#12357a', '#0a1f4d', '#f7b500', '#f08a00', 'white'
def F(size, italic=False):
    noms = ('LiberationSans-BoldItalic.ttf', 'arialbi.ttf') if italic else ('LiberationSans-Bold.ttf', 'arialbd.ttf')
    for n in noms:
        for p in ('', '/usr/share/fonts/truetype/liberation/'):
            try: return ImageFont.truetype(p + n, size)
            except OSError: pass
    return ImageFont.load_default()
im = Image.new('RGBA', (S, S), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
d.ellipse((6, 6, S-6, S-6), fill=BLANC, outline=BLEU, width=26)
d.ellipse((50, 50, S-50, S-50), outline=JAUNE, width=6)
# Soleil levant : rayons + demi-disque
cx, cy, r = c, 470, 150
for i in range(11):
    a = math.radians(180 + 18 * i)
    x1, y1 = cx + (r + 30) * math.cos(a), cy + (r + 30) * math.sin(a)
    x2, y2 = cx + (r + 120) * math.cos(a), cy + (r + 120) * math.sin(a)
    d.line((x1, y1, x2, y2), fill=JAUNE, width=26)
d.pieslice((cx - r, cy - r, cx + r, cy + r), 180, 360, fill=JAUNE)
d.pieslice((cx - r + 40, cy - r + 40, cx + r - 40, cy + r - 40), 180, 360, fill=ORANGE)
# Route (deux bandes courbes bleues)
d.chord((120, 430, 900, 640), 180, 360, fill=BLEU)
d.chord((170, 468, 860, 640), 180, 360, fill=BLANC)
d.rectangle((110, 520, 914, 640), fill=BLANC)
# Nom
d.text((c, 610), 'SOLEIL', font=F(190, True), fill=BLEU, anchor='mm', stroke_width=5, stroke_fill=BLEU_F)
d.text((c, 750), 'TRANSPORT', font=F(108, True), fill=BLEU_F, anchor='mm')
d.rounded_rectangle((175, 820, S-175, 900), 20, fill=BLEU)
d.text((c, 860), 'DAKAR - BAMAKO', font=F(50), fill=BLANC, anchor='mm')
im.save(out)
