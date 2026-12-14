/* Réglages du client : TOUT ce qui change d'une entreprise à l'autre est ici.
   MODÈLE à copier : clients/_modele → clients/<nom>, puis remplir.
   Pour un autre client : copier ce fichier dans clients/<nom>/client.js et le modifier
   (voir README, « Ajouter un nouveau client »). */
(typeof window !== 'undefined' ? window : globalThis).CLIENT = {
  /* En-tête du ticket */
  entreprise: {
    sigle: 'SIGLE',
    nom: 'Nom complet de l entreprise',
    gerant: 'NOM DU GÉRANT',
    tel: 'Tel. 77 000 00 00',
    lignes: 'Ville A - Ville B',
    info: 'Chargement tous les jours',
    adresse: 'Adresse',
    slogan: 'Votre partenaire de confiance !'
  },

  /* Numéros de reçu : PREFIXE-000001, PREFIXE-000002… */
  prefixe: 'XXX',

  /* Liste proposée dans « Destination » (dans cet ordre). « Autre (écrire)… » est ajouté automatiquement. */
  destinations: ['Ville 1', 'Ville 2', 'Ville 3'],

  /* Serveur de suivi à distance. Laisser '' si le client n'a pas le suivi : la partie « Suivi à distance » est alors cachée. */
  suiviUrl: '',

  /* Couleur principale (barre du téléphone) */
  couleur: '#1f3fae'
};
