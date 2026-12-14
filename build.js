/* Prépare le site d'UN client dans le dossier dist/ (utilisé par Vercel).
   - copie web/ (le code commun, réglé pour T.B.T.L par défaut) ;
   - puis pose par-dessus les fichiers de clients/<CLIENT>/ (client.js, logo, icônes, manifest…).
   Le client est choisi par la variable d'environnement CLIENT (sans elle : T.B.T.L).
   Essai en local :  CLIENT=nouveau node build.js   puis ouvrir dist/ */
const fs = require('fs'), path = require('path');

const client = (process.env.CLIENT || 'tbtb').trim().toLowerCase();
const racine = __dirname, dist = path.join(racine, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(racine, 'web'), dist, { recursive: true });

if (client !== 'tbtb') {
  const dossier = path.join(racine, 'clients', client);
  if (!fs.existsSync(path.join(dossier, 'client.js'))) {
    console.error(`Client « ${client} » introuvable : il faut au moins clients/${client}/client.js`);
    process.exit(1);
  }
  fs.cpSync(dossier, dist, { recursive: true });
}
console.log(`Site prêt dans dist/ pour le client : ${client}`);
