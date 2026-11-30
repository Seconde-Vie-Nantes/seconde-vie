/* Articles de la boutique Seconde Vie.
   Ajoute un objet par article dans ce tableau. Rien n'est affiché tant que
   ce tableau est vide : c'est normal, en attente des vrais articles.
   Champs :
   - id        : identifiant unique dans l'URL (article.html?id=...)
   - titre
   - categorie : ex. "Conseils", "Réparation", "Actu"
   - resume    : 1-2 phrases, affichées sur la carte de la boutique
   - image     : URL de l'image de couverture (facultatif)
   - date      : "2026-11-30" (facultatif, affiché en clair)
   - auteur    : facultatif
   - contenuHtml : le corps de l'article, en HTML (paragraphes <p>, titres <h2>, etc.)
*/
var ARTICLES = [
  // Exemple (à retirer une fois les vrais articles ajoutés) :
  // {
  //   id: "exemple-entretien-smartphone",
  //   titre: "5 gestes simples pour prolonger la vie de votre smartphone",
  //   categorie: "Conseils",
  //   resume: "Quelques habitudes faciles qui évitent bien des pannes et des réparations.",
  //   image: "",
  //   date: "2026-11-30",
  //   auteur: "Seconde Vie",
  //   contenuHtml: "<p>Texte de l'article ici...</p>"
  // }
];

/* Produits de la boutique (vente.html / boutique.html).
   Rempli depuis le formulaire « + » de la page (bouton ⚙ Admin pour le voir),
   puis téléchargé via « 💾 Enregistrer » pour remplacer ce fichier.
   Structure d'un produit : voir assets/vente.js (ajoutProduit). */
var PRODUITS = [];
