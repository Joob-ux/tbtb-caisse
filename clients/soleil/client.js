/* Réglages du client S.T — fabriqué par nouveau-client/creer-client.py à partir de la fiche.
   Modifié à la main après le script : téléphones Sénégal / Mali sur deux lignes (champs adresse et tel),
   colis sur plusieurs lignes (colisLignes), numéros maliens et sénégalais (telMali), destination fixe Bamako, somme obligatoire. */
(typeof window !== 'undefined' ? window : globalThis).CLIENT = {
  entreprise: {
    sigle: "S.T",
    nom: "Soleil Transport",
    gerant: "BA",
    tel: "Mali : 79.95.31.28 / 72.58.25.97 / 64.33.18.33 / 70.99.54.35",
    lignes: "Dakar - Bamako : bagages et colis",
    info: "Marché Mali, à côté de la banque BHS",
    adresse: "Sénégal : 77.110.22.46 / 77.597.87.04 / 78.582.39.41 / 77.195.96.43",
    slogan: "Votre partenaire de confiance !",
    telEnBas: true
  },
  prefixe: "SOL",
  destinations: ["Bamako"],
  destinationFixe: "Bamako",
  colisLignes: true,
  telMali: true,
  suiviUrl: "https://soleil-suivi-g2vd.onrender.com",
  couleur: "#12357a"
};
