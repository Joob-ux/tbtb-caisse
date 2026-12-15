"""Logo clair de T.B.T.L pour le ticket imprimé (fond blanc, traits nets : lisible en noir et blanc).
   python dessin-logo-tbtb.py ../web/assets/logo-ticket.jpg"""
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
S = 1024; c = S // 2
BLEU, BLEU_F, JAUNE, JAUNE_F, BLANC, NOIR, GRIS = '#1f3fae', '#0d1f63', '#ffcc00', '#e0a800', 'white', '#1b1b1b', '#bdbdbd'
def F(size, italic=False):
    try: return ImageFont.truetype('arialbi.ttf' if italic else 'arialbd.ttf', size)
    except OSError: return ImageFont.load_default()
im = Image.new('RGB', (S, S), BLANC); d = ImageDraw.Draw(im)
d.ellipse((6, 6, S-6, S-6), fill=BLANC, outline=BLEU, width=26)
d.ellipse((50, 50, S-50, S-50), outline=JAUNE_F, width=6)
# Sigle TB
d.text((c, 160), 'TB', font=F(170, True), fill=BLEU, anchor='mm', stroke_width=8, stroke_fill=BLEU_F)
d.text((c, 272), 'TOUBA BAKHDATÉ', font=F(66), fill=BLEU_F, anchor='mm')

# --- Gros camion semi-remorque (cabine à droite) ---
yb = 520
d.rectangle((180, yb-26, 850, yb-6), fill=NOIR)
d.rounded_rectangle((172, 318, 632, yb-26), 10, fill=BLANC, outline=BLEU_F, width=6)
d.rectangle((178, 420, 626, 440), fill=BLEU)
d.rectangle((178, 448, 626, 462), fill=JAUNE_F)
d.text((402, 370), 'T.B.T.L', font=F(64, True), fill=BLEU, anchor='mm')
d.rectangle((632, yb-40, 662, yb-20), fill=NOIR)
cab = [(658, yb-8), (658, 345), (676, 327), (790, 327), (812, 345), (848, 422), (856, 434), (856, yb-8)]
d.polygon(cab, fill=BLANC)
d.line(cab + [cab[0]], fill=BLEU_F, width=6)
d.polygon([(700, 347), (790, 347), (826, 420), (700, 420)], fill=NOIR)
d.line((692, 436, 692, yb-16), fill=BLEU_F, width=4)
d.rectangle((662, 436, 852, 450), fill=BLEU)
d.ellipse((826, 456, 850, 480), fill=JAUNE, outline=BLEU_F, width=3)
d.rectangle((842, yb-34, 864, yb-6), fill=GRIS, outline=NOIR)
d.rectangle((644, 300, 656, 345), fill=GRIS, outline=NOIR)
for wx in (262, 368, 772):
    d.ellipse((wx-50, yb-50, wx+50, yb+50), fill=NOIR, outline=BLEU_F, width=4)
    d.ellipse((wx-22, yb-22, wx+22, yb+22), fill=GRIS)
d.rectangle((140, yb+56, S-140, yb+64), fill=BLEU_F)

# --- Nom ---
d.rounded_rectangle((110, 640, S-110, 740), 26, fill=BLANC, outline=BLEU_F, width=6)
d.text((c, 690), 'TRANSPORT LOGISTIQUE', font=F(60), fill=BLEU_F, anchor='mm')
d.text((c, 800), 'Dakar - Touba - Bakel', font=F(46), fill=BLEU_F, anchor='mm')
d.text((c, 870), 'Votre partenaire de confiance !', font=F(36, True), fill=JAUNE_F, anchor='mm', stroke_width=1, stroke_fill=BLEU_F)
if out.lower().endswith('.jpg'): im.resize((360, 360), Image.LANCZOS).save(out, quality=90)
else: im.save(out)
