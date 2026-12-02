/* ════════════════════════════════════════════════════════════════
   SECONDE VIE — DONNÉES DES ARTICLES
   ────────────────────────────────────────────────────────────────
   C'est LE SEUL fichier à modifier pour gérer ta boutique.

   ▸ AJOUTER UN ARTICLE :
     1. Connecte-toi avec ton compte réparateur (Espace perso) : le
        mode Admin de la page Vente s'active alors automatiquement.
     2. Clique sur + et remplis le formulaire
     3. Clique « Générer le code »
     4. Copie le bloc mk(...) affiché
     5. Colle-le ici, dans la liste DEF (avant le ] final),
        sans oublier la virgule à la fin de la ligne précédente.

   ▸ FORMAT D'UNE LIGNE :
     mk( 'id' , 'Titre' , 'Catégorie' , 'Marque' , { prix } , { options } )

     • id        : identifiant TEXTE unique, sans espace ni accent
                   (ex. 'manette_ps5'). Sert d'adresse : vente/manette_ps5
     • Catégorie : 'Smartphone' | 'PC / Mac' | 'Console' | 'Manette'
                   | 'Jeu vidéo' | 'Enceinte' | 'Accessoire' | 'Autre'
     • Marque    : 'PlayStation' | 'Xbox' | 'Nintendo' | 'iPhone'
                   | 'Samsung' | '' (vide si aucune)
     • prix      : { neuf:0, mod:0, recA:0, recB:0, recC:0, occ:0 }
                   (mets seulement les états proposés ; un état absent
                    s'affiche « Indisponible » sur la fiche)
     • options   : { vedette:true, sold:true, draft:true, desc:'…',
                     colors:[ {name:'Blanc', hex:'#ffffff',
                               imgs:['https://…','https://…']} ] }

   ▸ L'IMAGE de l'article = la 1re photo de la 1re couleur.
   ════════════════════════════════════════════════════════════════ */

var EMOJI={Smartphone:'📱','PC / Mac':'💻',Console:'🎮',Manette:'🕹','Jeu vidéo':'🎯',Enceinte:'🔊',Accessoire:'🎧',Autre:'📦'};

/* Types d'appareils masqués côté client (gérés via le mode Admin) */
var HIDDEN_CATS=[];

/* Numéro de version des données.
   ▸ À CHAQUE FOIS que tu modifies les articles ci-dessous,
     augmente ce numéro de 1 (ex. 2, puis 3…).
   Cela force le navigateur à recharger les nouveaux articles
   au lieu de garder une ancienne version en mémoire. */
var DATA_VERSION=33;

/* États & descriptions (consoles / général) */
/* États AVEC Modifié (Manette + Console) */
var ETATS_MOD=[
  ['neuf','Neuf','Jamais utilisé, sous emballage'],
  ['mod','Modifié','Pièces remplacées, aspect soigné'],
  ['recA','Reconditionné grade A','Aucune trace visible à 30 cm'],
  ['recB','Reconditionné grade B','Légères traces visibles'],
  ['recC','Reconditionné grade C','Traces marquées, 100% fonctionnel'],
  ['occ','Occasion','Vendu en l\'état, jamais démonté']
];
/* États SANS Modifié (smartphone, PC, etc.) — ordre : Neuf, Occasion, A, B, C */
var ETATS_STD=[
  ['neuf','Neuf','Jamais utilisé, sous emballage'],
  ['occ','Occasion','Fonctionnel, nettoyé'],
  ['recA','Reconditionné grade A','Comme neuf, aucune trace'],
  ['recB','Reconditionné grade B','Légères traces d\'usage'],
  ['recC','Reconditionné grade C','Traces visibles, 100% fonctionnel']
];
/* Compat ascendante : anciens noms */
var ETATS=ETATS_STD;
var ETATS_M=ETATS_MOD;
/* Renvoie la liste des grades selon le type d'appareil */
function gradesFor(cat){
  return (cat==='Manette'||cat==='Console')?ETATS_MOD:ETATS_STD;
}

/* Marques proposées selon le type d'appareil (formulaire) */
var BRANDS_BY_CAT={
  Smartphone:['iPhone','Samsung','Xiaomi','Google Pixel','Huawei','OnePlus','Oppo','Honor','Sony','Motorola','Nokia','Realme','Asus','Autre'],
  'PC / Mac':['Apple','Asus','Dell','HP','Lenovo','Acer','MSI','Microsoft','Autre'],
  Console:['PlayStation','Xbox','Nintendo'],
  Manette:['PlayStation','Xbox','Nintendo'],
  'Jeu vidéo':['PlayStation','Xbox','Nintendo'],
  Enceinte:[],
  Accessoire:['PlayStation','Xbox','Nintendo','iPhone','Samsung'],
  Autre:[]
};
/* Stockages proposés (smartphones) — supplément ajouté au prix de base */
var STORAGES=['8 Go','16 Go','32 Go','64 Go','128 Go','256 Go','512 Go','1 To','2 To'];

/* Appareils proposés pour la compatibilité d'une manette */
var COMPAT_DEVICES=['PS5','PS4','PS3','Xbox Series X|S','Xbox One','Xbox 360','Nintendo Switch','Nintendo Switch 2','Android','iPhone','Windows (PC)','Linux','Mac'];
/* Modes de connexion possibles par appareil */
var COMPAT_MODES=['Par câble','Sans fil','Avec adaptateur','Bluetooth','Adaptateur sans fil'];
/* Connectiques possibles (par appareil compatible) — choix unique */
var CONNECTIQUES=['Non vérifié','Jack 3.5mm','USB-C','USB micro-B','USB-A','Lightning','Propriétaire'];
/* Embouts de câble proposés + longueurs */
var CABLE_TIPS=['USB-C','USB-A'];
var CABLE_LENGTHS=['1 m','2 m','3 m'];

/* Fabrique un article (valeurs par défaut). Les PRIX sont par couleur. */
function mk(id,title,cat,brand,opts){
  return Object.assign(
    {id:id,title:title,cat:cat,brand:brand||'',desc:'',sold:false,vedette:false,boiteOption:false,draft:false,colors:[]},
    opts||{}
  );
}

/* ════════════════════════════════════════════════════════════════
   LISTE DES ARTICLES
   ════════════════════════════════════════════════════════════════ */
var DEF=[

  mk('manette_ps5', 'DualSense PS5', 'Manette', 'PlayStation',
    {
      vedette:true,
      boiteOption:true,
      cable:{ fixed:'USB-C', embouts:['USB-C','USB-A'], lengths:[{ len:'1 m', price:8 }, { len:'2 m', price:12 }, { len:'3 m', price:16 }] },
      conn:['USB-C'],
      compat:[{ device:'PS5', modes:['Par câble','Bluetooth'] }, { device:'PS4', modes:['Par câble'] }, { device:'Windows (PC)', modes:['Par câble','Bluetooth'] }, { device:'iPhone', modes:['Bluetooth'] }, { device:'Android', modes:['Par câble','Bluetooth'] }],
      desc:'Manette sans fil DualSense pour PS5. Testée, retours haptiques et gâchettes adaptatives fonctionnels. Garantie 1 mois.',
      colors:[
        { name:'Blanc', hex:'#ffffff',
          prix:{ neuf:74.99, recA:50, recB:45, recC:40, occ:45 },
          imgs:[
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-white-accessory-front-hero-1?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-white-accessory-top-left-hero-2?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-white-accessory-box-front-eu-hero-4?$Background_Large$'
          ] },
        { name:'Midnight Black', hex:'#1a1a1a',
          prix:{ neuf:74.99, recA:52, recB:46, recC:41, occ:46 },
          imgs:[
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-midnight-black-accessory-front?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-midnight-black-accessory-top-left?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-black-accessory-box-front-eu?$Background_Large$'
          ] },
        { name:'Starlight Blue', hex:'#4ebbf6',
          prix:{ neuf:79.99, recA:55, recB:49 },
          imgs:[
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-starlight-blue-accessory-front?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-starlight-blue-accessory-top-left-hero-2?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-starlight-blue-accessory-front-right-hero-4?$Background_Large$',
            'https://media.direct.playstation.com/is/image/psdglobal/2025-dualsense-ps5-controller-starlight-blue-accessory-package?$Background_Large$'
          ] }
      ]
    }
  ),

  mk('console_ps5', 'Console PS5', 'Console', 'PlayStation',
    { desc:'Console PlayStation 5 reconditionnée, manette incluse, testée et garantie 1 mois.',
      colors:[ { name:'Blanc', hex:'#ffffff', prix:{ neuf:499, recA:399, recB:359, occ:340 }, imgs:[] } ] }
  ),

  mk('smartphone_iphone13', 'iPhone 13', 'Smartphone', 'iPhone',
    { desc:'iPhone 13 reconditionné, batterie testée, garanti 1 mois.',
      storage:[ { size:'128 Go', sup:0 }, { size:'256 Go', sup:60 }, { size:'512 Go', sup:130 } ],
      conn:['Lightning'],
      colors:[
        { name:'Minuit', hex:'#1f2733', prix:{ neuf:599, recA:449, recB:399, recC:359, occ:340 }, imgs:[] },
        { name:'Lumière stellaire', hex:'#faf6ef', prix:{ neuf:599, recA:449, recB:399, occ:350 }, imgs:[] }
      ] }
  ),

  mk('pc_macbook_air', 'MacBook Air M1', 'PC / Mac', 'Apple',
    { desc:'MacBook Air M1 reconditionné, excellent état, garanti 1 mois.',
      storage:[ { size:'256 Go', sup:0 }, { size:'512 Go', sup:120 } ],
      colors:[ { name:'Gris sidéral', hex:'#3b3b3d', prix:{ neuf:1099, recA:749, recB:679, occ:640 }, imgs:[] } ] }
  ),

  mk('jeu_mario_kart', 'Mario Kart 8 Deluxe', 'Jeu vidéo', 'Nintendo',
    { desc:'Jeu Nintendo Switch, boîte et notice incluses.',
      colors:[ { name:'Édition standard', hex:'#e4000f', prix:{ neuf:59, occ:42 }, imgs:[] } ] }
  ),

  mk('enceinte_jbl', 'Enceinte JBL Flip', 'Enceinte', '',
    { desc:'Enceinte Bluetooth portable, testée, autonomie vérifiée.',
      colors:[ { name:'Noir', hex:'#1a1a1a', prix:{ neuf:99, recA:69, occ:55 }, imgs:[] } ] }
  ),

  mk('accessoire_casque', 'Casque Pulse 3D', 'Accessoire', 'PlayStation',
    { desc:'Casque-micro sans fil PS5, coussinets nettoyés.',
      conn:['USB-C','Jack 3.5mm'],
      colors:[ { name:'Blanc', hex:'#ffffff', prix:{ neuf:99, recA:69, occ:59 }, imgs:[] } ] }
  )

];
