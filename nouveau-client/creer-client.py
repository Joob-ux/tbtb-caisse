"""Crée un nouveau client (caisse + suivi) à partir de FICHE-CLIENT.txt et du logo posé à côté.

    python creer-client.py                 (lit FICHE-CLIENT.txt dans ce dossier)
    python creer-client.py autre-fiche.txt

Ce que le script fabrique (il peut être relancé : il remplace les fichiers du client, jamais ceux de T.B.T.L) :
  tbtb-caisse/clients/<id>/   client.js, manifest.webmanifest, assets/logo-ticket.jpg, icons/icon-192.png, icons/icon-512.png
  tbtb-suivi/clients/<id>/    logo.jpg, icon.png
  tbtb-suivi/render.yaml      un service « <id>-suivi » ajouté (base de données <id>_db, séparée de tbtb_db)
  REGLAGES-<id>.txt           ce qu'il reste à cliquer sur Vercel et Render
"""
import json, re, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
CAISSE = ICI.parent
SUIVI = CAISSE.parent / 'tbtb-suivi'
INTERDITS = {'tbtb', 'tbtl', '_modele', 'modele'}


def stop(msg):
    print('\n  ERREUR : ' + msg + '\n')
    sys.exit(1)


def lire_fiche(chemin):
    champs, dest, dans_dest = {}, [], False
    for brut in chemin.read_text(encoding='utf-8-sig').splitlines():
        ligne = brut.strip()
        if ligne.startswith('--- DESTINATIONS'):
            dans_dest = True; continue
        if ligne.startswith('--- FIN'):
            dans_dest = False; continue
        if not ligne or ligne.startswith('#') or ligne.startswith('='):
            continue
        if dans_dest:
            dest.append(ligne); continue
        if ':' in ligne:
            cle, val = ligne.split(':', 1)
            champs[cle.strip().lower()] = val.strip()
    return champs, dest


def champ(c, nom, obligatoire=True):
    v = c.get(nom.lower(), '').strip()
    if obligatoire and not v:
        stop(f'« {nom} » est vide dans la fiche.')
    return v


def images(logo, sigle, couleur):
    from PIL import Image, ImageDraw, ImageFont
    if logo:
        im = Image.open(logo)
        if im.mode in ('RGBA', 'LA', 'P'):   # fond transparent → blanc
            im = im.convert('RGBA'); fond = Image.new('RGBA', im.size, 'white'); fond.alpha_composite(im); im = fond
        im = im.convert('RGB')
        c = min(im.size); g, h = (im.width - c) // 2, (im.height - c) // 2
        im = im.crop((g, h, g + c, h + c)).resize((512, 512), Image.LANCZOS)
    else:   # pas de logo : un rond de couleur avec le sigle
        im = Image.new('RGB', (512, 512), 'white')
        d = ImageDraw.Draw(im); d.ellipse((8, 8, 504, 504), fill=couleur)
        taille = 200 if len(sigle) <= 5 else 130
        try: police = ImageFont.truetype('arialbd.ttf', taille)
        except OSError: police = ImageFont.load_default()
        d.text((256, 256), sigle, fill='white', font=police, anchor='mm')
    return im


def main():
    try: sys.stdout.reconfigure(errors='replace')
    except Exception: pass
    fiche = ICI / (sys.argv[1] if len(sys.argv) > 1 else 'FICHE-CLIENT.txt')
    if not fiche.exists(): stop(f'fiche introuvable : {fiche}')
    c, destinations = lire_fiche(fiche)

    ident = champ(c, 'Identifiant').lower()
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', ident): stop('« Identifiant » : minuscules, chiffres et tirets seulement (ex. sotrac).')
    if ident in INTERDITS: stop(f'« {ident} » est réservé (T.B.T.L ou modèle). Choisir un autre identifiant.')
    prefixe = champ(c, 'Préfixe des reçus').upper()
    if not re.fullmatch(r'[A-Z]{2,8}', prefixe): stop('« Préfixe des reçus » : 2 à 8 lettres (ex. STF).')
    if prefixe in ('TBTL', 'TBTB'): stop('ce préfixe est celui de T.B.T.L.')
    couleur = champ(c, 'Couleur', False) or '#1f3fae'
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', couleur): stop('« Couleur » : code du type #1f3fae.')
    email = champ(c, 'Email du gérant (suivi)')
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email): stop('« Email du gérant (suivi) » invalide.')
    if not destinations: stop('aucune destination entre « --- DESTINATIONS --- » et « --- FIN --- ».')
    if not SUIVI.exists(): stop(f'dossier du suivi introuvable : {SUIVI}')

    E = {'sigle': champ(c, 'Sigle'), 'nom': champ(c, 'Nom complet'), 'gerant': champ(c, 'Gérant'),
         'tel': champ(c, 'Téléphones'), 'lignes': champ(c, 'Lignes'), 'info': champ(c, 'Info', False),
         'adresse': champ(c, 'Adresse'), 'slogan': champ(c, 'Slogan', False)}
    if not E['tel'].lower().startswith('tel'): E['tel'] = 'Tel. ' + E['tel']
    tel_en_bas = champ(c, 'Téléphones en bas', False).lower() in ('oui', 'o', 'yes', '1')

    adresse_caisse = f'https://{ident}-caisse.vercel.app'
    adresse_suivi = champ(c, 'Adresse du suivi', False).rstrip('/') or f'https://{ident}-suivi.onrender.com'

    # ---------- Caisse ----------
    dc = CAISSE / 'clients' / ident
    (dc / 'assets').mkdir(parents=True, exist_ok=True); (dc / 'icons').mkdir(exist_ok=True)
    j = lambda v: json.dumps(v, ensure_ascii=False)
    (dc / 'client.js').write_text(f"""/* Réglages du client {E['sigle']} — fabriqué par nouveau-client/creer-client.py à partir de la fiche.
   Pour changer quelque chose : modifier la fiche et relancer le script (ou modifier ici directement). */
(typeof window !== 'undefined' ? window : globalThis).CLIENT = {{
  entreprise: {{
    sigle: {j(E['sigle'])},
    nom: {j(E['nom'])},
    gerant: {j(E['gerant'])},
    tel: {j(E['tel'])},
    lignes: {j(E['lignes'])},
    info: {j(E['info'])},
    adresse: {j(E['adresse'])},
    slogan: {j(E['slogan'])}{',' + chr(10) + '    telEnBas: true' if tel_en_bas else ''}
  }},
  prefixe: {j(prefixe)},
  destinations: {j(destinations)},
  suiviUrl: {j(adresse_suivi)},
  couleur: {j(couleur)}
}};
""", encoding='utf-8')
    manifest = {'name': 'Caisse ' + E['sigle'], 'short_name': E['sigle'], 'description': 'Reçus de transport - ' + E['nom'],
                'lang': 'fr', 'start_url': './index.html', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
                'background_color': '#eef1f8', 'theme_color': couleur,
                'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                          {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}]}
    (dc / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    logo = next((ICI / n for n in ('logo.jpg', 'logo.jpeg', 'logo.png') if (ICI / n).exists()), None)
    im = images(logo, E['sigle'], couleur)
    # Logo du ticket : logo-ticket.png à côté de la fiche (version claire, mieux à l'impression), sinon le logo
    lt = ICI / 'logo-ticket.png'
    im_ticket = images(lt, E['sigle'], couleur) if lt.exists() else im
    from PIL import Image
    im_ticket.save(dc / 'assets' / 'logo-ticket.jpg', quality=85)
    im.save(dc / 'icons' / 'icon-512.png')
    im.resize((192, 192), Image.LANCZOS).save(dc / 'icons' / 'icon-192.png')

    # ---------- Suivi ----------
    ds = SUIVI / 'clients' / ident
    ds.mkdir(parents=True, exist_ok=True)
    im.resize((256, 256), Image.LANCZOS).save(ds / 'logo.jpg', quality=85)
    im.resize((192, 192), Image.LANCZOS).save(ds / 'icon.png')

    # Service Render ajouté au blueprint (remplacé s'il existe déjà) ; le service tbtb-suivi n'est pas modifié
    ry = SUIVI / 'render.yaml'
    texte = ry.read_text(encoding='utf-8')
    debut, fin = f'  # >>> client {ident}\n', f'  # <<< client {ident}\n'
    texte = re.sub(re.escape(debut) + r'.*?' + re.escape(fin), '', texte, flags=re.S)
    q = lambda v: json.dumps(v, ensure_ascii=False)   # chaîne YAML sûre
    bloc = f"""{debut}  # Suivi du client {E['sigle']} : même code, base séparée {ident.replace('-', '_')}_db (tbtb_db n'est pas touchée)
  - type: web
    name: {ident}-suivi
    runtime: node
    plan: free
    region: frankfurt
    buildCommand: npm install --omit=dev
    startCommand: node server.js
    healthCheckPath: /api/etat
    envVars:
      - key: NODE_VERSION
        value: "20"
      - key: NODE_ENV
        value: production
      - key: DB_HOST
        fromService:
          type: pserv
          name: gestpro-mysql
          property: host
      - key: DB_PORT
        value: "3306"
      - key: DB_NAME
        value: {ident.replace('-', '_')}_db
      - key: DB_USER
        value: root
      - key: DB_PASSWORD
        fromService:
          type: pserv
          name: gestpro-mysql
          envVarKey: MYSQL_ROOT_PASSWORD
      - key: ADMIN_EMAIL
        value: {q(email)}
      - key: ALLOWED_ORIGINS
        value: {q(adresse_caisse)}
      - key: CLIENT
        value: {ident}
      - key: ENTREPRISE_NOM
        value: {q(E['nom'])}
      - key: ENTREPRISE_SIGLE
        value: {q(E['sigle'])}
{fin}"""
    ry.write_text(texte.rstrip('\n') + '\n\n' + bloc, encoding='utf-8')

    # ---------- Ce qu'il reste à faire ----------
    reglages = ICI / f'REGLAGES-{ident}.txt'
    reglages.write_text(f"""CLIENT {E['sigle']} ({ident}) — ce qu'il reste à faire
=====================================================================
Les fichiers sont prêts. Il reste à les mettre en ligne :

1) Enregistrer et envoyer sur GitHub les deux dépôts (tbtb-caisse et tbtb-suivi).

2) CAISSE — Vercel : Add New… > Project > importer le dépôt tbtb-caisse
   - Project Name : {ident}-caisse          → adresse prévue : {adresse_caisse}
   - Environment Variables : CLIENT = {ident}
   - Deploy. (Le projet TBTB existant ne change pas.)

3) SUIVI — Render : Blueprints > le blueprint de tbtb-suivi > « Sync »
   Le service « {ident}-suivi » apparaît (base {ident.replace('-', '_')}_db, séparée de tbtb_db).

4) Vérifier les adresses réelles :
   - si l'adresse Vercel n'est pas {adresse_caisse} :
       Render > {ident}-suivi > Environment > ALLOWED_ORIGINS = la vraie adresse
   - si l'adresse Render n'est pas {adresse_suivi} :
       mettre la vraie adresse dans la fiche, ligne « Adresse du suivi : »,
       relancer  python creer-client.py , puis renvoyer sur GitHub.

5) Premier mot de passe du gérant ({email}) : ouvrir l'adresse du suivi sur son téléphone,
   comme pour TBTB. Puis sur la caisse : Historique > Suivi à distance > Connecter la caisse.
""", encoding='utf-8')

    print(f"""
  Client « {E['sigle']} » prêt.
    Caisse : {dc.relative_to(CAISSE.parent)}
    Suivi  : {ds.relative_to(CAISSE.parent)}  + service ajouté dans tbtb-suivi/render.yaml
    Logo   : {logo.name if logo else 'aucun logo trouvé → rond de couleur avec le sigle'}
    {len(destinations)} destinations, reçus {prefixe}-000001…

  Suite : voir {reglages.name}
""")


if __name__ == '__main__':
    main()
