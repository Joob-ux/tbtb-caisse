/* Réglages du client : TOUT ce qui change d'une entreprise à l'autre est ici.
   Ce fichier est celui de T.B.T.L (client par défaut).
   Pour un autre client : copier ce fichier dans clients/<nom>/client.js et le modifier
   (voir README, « Ajouter un nouveau client »). */
(typeof window !== 'undefined' ? window : globalThis).CLIENT = {
  /* En-tête du ticket */
  entreprise: {
    sigle: 'T.B.T.L',
    nom: 'Touba Bakhdaté Transport Logistique',
    gerant: 'DJILY THIANE',
    tel: 'Tel. 78 161 18 18 - 78 161 17 17',
    lignes: 'Dakar - Touba - Ourossogui - Bakel',
    info: 'Chargement tous les jours',
    adresse: 'Rond-point Pompier, immeuble 4C',
    slogan: 'Votre partenaire de confiance !',
    telEnBas: true                    // téléphones en dernière ligne de l'en-tête du ticket
  },

  /* Numéros de reçu : PREFIXE-000001, PREFIXE-000002… */
  prefixe: 'TBTL',

  /* Liste proposée dans « Destination » (dans cet ordre). « Autre (écrire)… » est ajouté automatiquement. */
  destinations: ['Bakel', 'Hounare', 'S’enthiou Bambaye', 'Kanel', 'Orkadiere', 'Bondji', 'Thianiaf', 'Bokiladji', 'Dounde',
    'Dialloube', 'Diamogel', 'Aore', 'Séme', 'Gasambiry', 'Bosiabe', 'Ndendory', 'Ouressogui', 'Ranirou'],

  /* Serveur de suivi à distance. Laisser '' si le client n'a pas le suivi : la partie « Suivi à distance » est alors cachée. */
  suiviUrl: 'https://gestpro-h8kg.onrender.com/suivi/tbtb',

  /* Couleur principale (barre du téléphone) */
  couleur: '#1f3fae'
};
