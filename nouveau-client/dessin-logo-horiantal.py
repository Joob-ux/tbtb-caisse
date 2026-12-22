"""Logo de Diouf Horiantal Transport (D.H.T) : camion sur fond clair.
   python dessin-logo-horiantal.py logo.png"""
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
S = 1024; c = S // 2
VERT, VERT_F, VERT_C, OR, BLANC, NOIR, GRIS = '#0b6e4f', '#06402e', '#cdeedd', '#f2b632', 'white', '#1b1b1b', '#bdbdbd'
def F(size, italic=False):
    noms = ('LiberationSans-BoldItalic.ttf', 'arialbi.ttf') if italic else ('LiberationSans-Bold.ttf', 'arialbd.ttf')
    for n in noms:
        for p in ('', '/usr/share/fonts/truetype/liberation/'):
            try: return ImageFont.truetype(p + n, size)
            except OSError: pass
    return ImageFont.load_default()
im = Image.new('RGBA', (S, S), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
d.ellipse((6, 6, S-6, S-6), fill=BLANC, outline=VERT, width=26)
d.ellipse((50, 50, S-50, S-50), outline=OR, width=6)
d.text((c, 175), 'DIOUF', font=F(170, True), fill=VERT, anchor='mm', stroke_width=6, stroke_fill=VERT_F)

# --- Camion (semi-remorque, cabine à droite) ---
yb = 560
d.rectangle((180, yb-26, 850, yb-6), fill=NOIR)                                   # châssis
d.rounded_rectangle((172, 300, 632, yb-26), 10, fill=VERT_C, outline=VERT_F, width=6)  # remorque claire
d.rectangle((178, 448, 626, 470), fill=VERT)
d.rectangle((178, 478, 626, 494), fill=OR)
d.text((402, 372), 'HORIANTAL', font=F(66, True), fill=VERT_F, anchor='mm')
d.rectangle((632, yb-40, 662, yb-20), fill=NOIR)                                  # attelage
cab = [(658, yb-8), (658, 382), (676, 364), (790, 364), (812, 382), (848, 462), (856, 474), (856, yb-8)]
d.polygon(cab, fill=BLANC)
d.line(cab + [cab[0]], fill=VERT_F, width=6)
d.polygon([(700, 384), (790, 384), (826, 458), (700, 458)], fill='#9fc9e8')      # vitre claire
d.line((692, 474, 692, yb-16), fill=VERT_F, width=4)                             # porte
d.rectangle((662, 474, 852, 490), fill=VERT)                                     # bande
d.ellipse((826, 496, 850, 520), fill=OR)                                         # phare
d.rectangle((842, yb-34, 864, yb-6), fill=GRIS)                                  # pare-choc
d.rectangle((644, 340, 656, 382), fill=GRIS, outline=NOIR)                       # échappement
for wx in (262, 368, 772):
    d.ellipse((wx-50, yb-50, wx+50, yb+50), fill=NOIR, outline=VERT_F, width=4)
    d.ellipse((wx-22, yb-22, wx+22, yb+22), fill=GRIS)
d.rectangle((140, yb+56, S-140, yb+64), fill=VERT_F)                             # route

# --- Nom ---
d.rounded_rectangle((95, 715, S-95, 805), 26, fill=BLANC, outline=VERT_F, width=6)
d.text((c, 760), 'DIOUF HORIANTAL TRANSPORT', font=F(44), fill=VERT_F, anchor='mm')
d.text((c, 855), 'Tamba - Kédougou', font=F(44), fill=VERT, anchor='mm')
im.save(out)
