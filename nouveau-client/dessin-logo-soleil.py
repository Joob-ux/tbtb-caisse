"""Logo de Soleil Transport (S.T) aux couleurs de l'affiche : soleil jaune-orange, bleu marine,
   camion (cabine blanche, remorque bleue), nom et ligne Dakar - Bamako.
   python dessin-logo-soleil.py logo.png"""
import sys, math
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
S = 1024; c = S // 2
BLEU, BLEU_F, BLEU_C, JAUNE, ORANGE, BLANC, NOIR, GRIS = '#14357f', '#0b1f4f', '#3b6fc4', '#f9b800', '#f08a00', 'white', '#1b1b1b', '#bfc5cf'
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

# --- Soleil levant derrière le camion ---
cx, cy, r = 300, 330, 95
for i in range(9):
    a = math.radians(195 + 18.75 * i)
    d.line((cx + (r + 22) * math.cos(a), cy + (r + 22) * math.sin(a), cx + (r + 85) * math.cos(a), cy + (r + 85) * math.sin(a)), fill=JAUNE, width=20)
d.pieslice((cx - r, cy - r, cx + r, cy + r), 180, 360, fill=JAUNE)
d.pieslice((cx - r + 28, cy - r + 28, cx + r - 28, cy + r - 28), 180, 360, fill=ORANGE)
# route en courbe (bleu clair), comme l'affiche
d.chord((140, 300, 620, 420), 180, 360, fill=BLEU_C)
d.chord((170, 318, 600, 420), 180, 360, fill=BLANC)

# --- Camion (semi-remorque bleue, cabine blanche à droite) ---
yb = 560
d.rectangle((150, yb-26, 870, yb-6), fill=NOIR)                                     # châssis
d.rounded_rectangle((140, 340, 640, yb-26), 12, fill=BLEU, outline=BLEU_F, width=6) # remorque
sx, sy, sr = 215, 445, 40                                                           # petit soleil
for i in range(7):
    a = math.radians(200 + 23 * i)
    d.line((sx + (sr + 8) * math.cos(a), sy + (sr + 8) * math.sin(a), sx + (sr + 30) * math.cos(a), sy + (sr + 30) * math.sin(a)), fill=JAUNE, width=8)
d.pieslice((sx - sr, sy - sr, sx + sr, sy + sr), 180, 360, fill=JAUNE)
d.text((420, 405), 'SOLEIL', font=F(78, True), fill=BLANC, anchor='mm')
d.text((420, 470), 'TRANSPORT', font=F(44, True), fill=BLANC, anchor='mm')
d.rectangle((146, 500, 634, 512), fill=JAUNE)
d.rectangle((640, yb-40, 668, yb-20), fill=NOIR)                                    # attelage
cab = [(664, yb-8), (664, 392), (682, 374), (800, 374), (822, 392), (860, 470), (868, 482), (868, yb-8)]
d.polygon(cab, fill=BLANC)
d.line(cab + [cab[0]], fill=BLEU_F, width=6)
d.polygon([(706, 394), (800, 394), (836, 466), (706, 466)], fill='#9fc9e8')        # vitre
d.line((698, 482, 698, yb-16), fill=BLEU_F, width=4)                               # porte
d.rectangle((668, 482, 864, 498), fill=BLEU)                                       # bande
d.ellipse((836, 502, 860, 526), fill=JAUNE)                                        # phare
d.rectangle((852, yb-34, 876, yb-6), fill=GRIS)                                    # pare-choc
d.rectangle((650, 348, 662, 392), fill=GRIS, outline=NOIR)                         # échappement
for wx in (240, 350, 460, 790):
    d.ellipse((wx-48, yb-48, wx+48, yb+48), fill=NOIR, outline=BLEU_F, width=4)
    d.ellipse((wx-20, yb-20, wx+20, yb+20), fill=GRIS)
d.rectangle((120, yb+56, S-120, yb+64), fill=BLEU_F)                               # route

# --- Nom ---
d.text((c, 700), 'SOLEIL', font=F(130, True), fill=BLEU, anchor='mm', stroke_width=4, stroke_fill=BLEU_F)
d.text((c, 800), 'TRANSPORT', font=F(78, True), fill=BLEU_F, anchor='mm')
d.rounded_rectangle((210, 845, S-210, 915), 20, fill=BLEU)
d.text((c, 880), 'DAKAR - BAMAKO', font=F(46), fill=BLANC, anchor='mm')
im.save(out)
