# Caisse T.B.T.B — Touba Bakhdaté Transport Logistique

Application de reçus de transport (Date, Nom, Destination, Téléphone, Colis, Somme).
Le même code sert pour deux usages :

| Étape | Appareil | Sortie du reçu |
|---|---|---|
| 1. Maintenant | Téléphone Android du client | PDF 58 mm, partagé par WhatsApp ou téléchargé |
| 2. Après l'achat du TPE | Sunmi V2s | Impression directe sur l'imprimante intégrée |

L'appli détecte seule où elle tourne : sur le Sunmi, le bouton devient « Valider et imprimer ».

## Contenu

```
web/        Application (HTML/JS) : installable sur téléphone, fonctionne hors ligne
  client.js       Réglages du client (infos, destinations, préfixe…) : à modifier ici
  ticket-pdf.js   Mise en page du ticket
  app.js          Formulaire, historique, PDF / impression
clients/    Réglages des autres clients (un dossier chacun, modèle : _modele)
build.js    Prépare dist/ pour un client (utilisé par Vercel)
android/    Projet Android Studio pour le Sunmi V2s (embarque le dossier web/)
```

Tout ce qui est propre à une entreprise (nom, gérant, téléphones, adresse, **destinations**, préfixe des reçus, suivi, couleur)
est dans **`web/client.js`**. C'est le fichier de T.B.T.L, le client par défaut.

## Ajouter un nouveau client (même appli, autres destinations)

Un seul code pour tous les clients : une correction faite une fois profite à tout le monde.

### Méthode rapide (recommandée)

1. Remplir `nouveau-client/FICHE-CLIENT.txt` et poser le logo du client à côté (`logo.jpg` ou `logo.png`).
2. Lancer `python creer-client.py` dans le dossier `nouveau-client`.
3. Suivre `nouveau-client/REGLAGES-<id>.txt` (mise en ligne sur Vercel et Render).

Le script crée la caisse et le suivi du client (logo, icônes, destinations, service Render avec sa propre base).
Il ne modifie aucun fichier de T.B.T.L. Le détail ci-dessous est ce qu'il fait à la main.

### Méthode manuelle

1. Copier le dossier `clients/_modele` en `clients/<nom>` (ex. `clients/sotrac`, en minuscules, sans espace).
2. Remplir `clients/<nom>/client.js` : infos du ticket, liste des destinations, préfixe des reçus.
3. Mettre dans `clients/<nom>/` le logo `assets/logo-ticket.jpg` et les icônes `icons/icon-192.png`, `icons/icon-512.png`
   (même chemins que dans `web/`). Sans ces fichiers, ce sont ceux de T.B.T.L qui sont utilisés.
4. Adapter `clients/<nom>/manifest.webmanifest` (nom de l'appli sur le téléphone).
5. Essai en local : `CLIENT=<nom> node build.js`, puis ouvrir le dossier `dist/`.
6. Mise en ligne : sur Vercel, **nouveau projet** depuis le même dépôt GitHub, avec la variable d'environnement
   `CLIENT=<nom>`. Chaque client a ainsi sa propre adresse, son icône et ses reçus séparés.
   (Le projet T.B.T.L n'a pas besoin de cette variable.)

Suivi à distance pour le nouveau client : nouveau service Render (Web Service) depuis le dépôt `tbtb-suivi`,
mêmes réglages que celui de T.B.T.L, sauf ces variables :

| Variable | Valeur |
|---|---|
| `DB_NAME` | `<nom>_db` : base **séparée**, celle de T.B.T.L (`tbtb_db`) n'est jamais touchée |
| `ALLOWED_ORIGINS` | adresse Vercel de la caisse du client |
| `ADMIN_EMAIL` | email du gérant du client |
| `CLIENT` | `<nom>` : logo et icône pris dans `tbtb-suivi/clients/<nom>/` (`logo.jpg`, `icon.png`) |
| `ENTREPRISE_NOM`, `ENTREPRISE_SIGLE` | nom affiché sur la page de suivi |

Puis mettre l'adresse de ce serveur dans `suiviUrl` du `client.js` du client.
Le service T.B.T.L n'a besoin d'aucune de ces nouvelles variables : sans elles, tout reste comme avant.

APK Sunmi : le projet Android embarque `web/`, donc pour l'instant seulement T.B.T.L.

## 1. Installer sur le téléphone (version PDF)

L'appli doit être en ligne en HTTPS pour s'installer et pour le bouton « Partager ».

1. Héberger le dossier `web/` en site statique : GitHub Pages, ou Render (Static Site, *Publish directory* = `web`).
2. Sur le téléphone, ouvrir l'adresse dans **Chrome**.
3. Menu ⋮ → **Ajouter à l'écran d'accueil** / **Installer l'application**.
4. L'icône « T.B.T.B » apparaît. L'appli marche ensuite **sans internet**.

Les reçus sont enregistrés **sur le téléphone** (pas de serveur). Si on vide les données de Chrome, l'historique est perdu.
La numérotation (TBTB-000001, 000002…) est propre à chaque appareil.

## 2. Générer l'APK pour le Sunmi V2s

Prérequis : Android Studio (JDK 17).

1. Ouvrir le dossier `android/` dans Android Studio (il crée le *Gradle wrapper* au besoin).
2. Laisser la synchronisation Gradle se terminer (télécharge le SDK Sunmi `com.sunmi:printerlibrary`).
3. **Build → Build APK(s)**. Le dossier `web/` est copié automatiquement dans l'APK.
4. Installer l'APK sur le Sunmi (câble USB ou clé USB, autoriser « sources inconnues »).

Le pont `PrinterBridge.java` expose `window.SunmiPrinter.print(json)` à l'interface web :
en-tête, détails en deux colonnes, montant en lettres, sur papier 58 mm (384 points).

> Le projet Android n'a pas encore été compilé ni testé sur un vrai Sunmi : faire un premier essai d'impression et ajuster les tailles de police dans `PrinterBridge.java` si besoin.

## Pistes d'évolution

- Synchroniser plusieurs appareils / agences (backend Node.js + PostgreSQL)
- Export de la caisse du jour (PDF ou Excel)
- Destination du colis et téléphone du destinataire
- QR code de suivi sur le ticket
