/* ════════════════════════════════════════════════
   SECONDE VIE — Données Réparation & Mod Console
   (reprises du fichier d'origine v96)
   ════════════════════════════════════════════════ */

var RB={
  phone:[
    {id:'apple',name:'Apple',cats:[
      {t:'iPhone',m:['iPhone 17e','iPhone 17 Pro Max','iPhone 17 Pro','iPhone 17','iPhone Air','iPhone 16e','iPhone 16 Pro Max','iPhone 16 Pro','iPhone 16 Plus','iPhone 16','iPhone 15 Pro Max','iPhone 15 Pro','iPhone 15 Plus','iPhone 15','iPhone 14 Pro Max','iPhone 14 Pro','iPhone 14 Plus','iPhone 14','iPhone SE 2022 (SE3)','iPhone 13 Pro Max','iPhone 13 Pro','iPhone 13 mini','iPhone 13','iPhone 12 Pro Max','iPhone 12 Pro','iPhone 12 mini','iPhone 12','iPhone SE 2020 (SE2)','iPhone 11 Pro Max','iPhone 11 Pro','iPhone 11','iPhone XR','iPhone XS Max','iPhone XS','iPhone X','iPhone SE 2016 (SE)','iPhone 8 Plus','iPhone 8','iPhone 7 Plus','iPhone 7','iPhone 6S Plus','iPhone 6S','iPhone 6 Plus','iPhone 6','iPhone 5S','iPhone 5C']}
    ]},
    {id:'samsung',name:'Samsung',cats:[
      {t:'Galaxy S',m:['S25 Ultra','S25+','S25','S24 Ultra','S24+','S24','S23 Ultra','S23+','S23','S22 Ultra','S22+','S22','S21 Ultra','S21+','S21','S20 Ultra','S20+','S20','S10+','S10','S9+','S9','S8+','S8']},
      {t:'Galaxy A',m:['A55','A54','A53','A35','A34','A33','A25','A15','A05','A52','A51','A50','A32','A31','A30','A22','A21S','A20','A12','A10']},
      {t:'Galaxy Z',m:['Z Fold 6','Z Fold 5','Z Fold 4','Z Fold 3','Z Flip 6','Z Flip 5','Z Flip 4','Z Flip 3']}
    ]},
    {id:'xiaomi',name:'Xiaomi',cats:[
      {t:'Xiaomi',m:['14 Ultra','14 Pro','14','13 Ultra','13 Pro','13','12 Pro','12','11','Mi 10 Pro','Mi 10']},
      {t:'Redmi Note',m:['Note 13 Pro+','Note 13 Pro','Note 13','Note 12 Pro+','Note 12 Pro','Note 12','Note 11 Pro','Note 11','Note 10 Pro','Note 10','Note 9','Note 8']},
      {t:'POCO',m:['X6 Pro','X6','X5 Pro','X5','F5 Pro','F5','M5','M4 Pro']}
    ]},
    {id:'google',name:'Google',cats:[{t:'Pixel',m:['Pixel 9 Pro XL','Pixel 9 Pro','Pixel 9','Pixel 8 Pro','Pixel 8','Pixel 7 Pro','Pixel 7','Pixel 7a','Pixel 6 Pro','Pixel 6','Pixel 6a','Pixel 5','Pixel 4a','Pixel 4','Pixel 3a','Pixel 3']}]},
    {id:'oneplus',name:'OnePlus',cats:[{t:'OnePlus',m:['OnePlus 12','OnePlus 11','10 Pro','9 Pro','OnePlus 9','8 Pro','8T','OnePlus 8','7 Pro','7T','6T','Nord 4','Nord 3','Nord CE 3']}]},
    {id:'honor',name:'Honor',cats:[{t:'Honor',m:['200 Pro','Honor 200','90 Pro','Honor 90','Magic 6 Pro','Magic 5 Pro','X9b','X8b','Honor 70','Honor 50']}]},
    {id:'huawei',name:'Huawei',cats:[{t:'P Series',m:['P60 Pro','P50 Pro','P50','P40 Pro','P40','P30 Pro','P30','P20 Pro','P20']},{t:'Mate',m:['Mate 60 Pro','Mate 50 Pro','Mate 40 Pro','Mate 30 Pro','Mate 20 Pro']}]},
    {id:'oppo',name:'Oppo',cats:[{t:'Oppo',m:['Find X7 Ultra','Find X6 Pro','Reno 11 Pro','Reno 11','Reno 10 Pro','Reno 10','A98','A78','A58']}]},
    {id:'sony',name:'Sony',cats:[{t:'Xperia',m:['1 VI','5 VI','10 VI','1 V','5 V','10 V','1 IV','5 IV','1 III']}]},
    {id:'motorola',name:'Motorola',cats:[{t:'Edge',m:['Edge 50 Ultra','Edge 50 Pro','Edge 50','Edge 40 Pro','Edge 40','Edge 30 Ultra']},{t:'Moto G',m:['G84','G54','G34','G73','G53','G23']}]},
    {id:'nokia',name:'Nokia',cats:[{t:'Nokia',m:['G42','G22','G21','X30','X10','8.3 5G','7.2','6.2','5.4','3.4']}]},
    {id:'vivo',name:'Vivo',cats:[{t:'Vivo',m:['X100 Pro','X90 Pro','V29 Pro','V29','V27 Pro','V27','Y78','Y36']}]},
    {id:'blackberry',name:'BlackBerry',cats:[{t:'BlackBerry',m:['KEY2 LE','KEY2','KEYone','Priv','Passport','Q10','Z30','Z10']}]},
    {id:'asus',name:'Asus',cats:[{t:'Zenfone',m:['Zenfone 11 Ultra','Zenfone 10','Zenfone 9','Zenfone 8']},{t:'ROG Phone',m:['ROG Phone 8 Pro','ROG Phone 8','ROG Phone 7','ROG Phone 6']}]},
    {id:'wiko',name:'Wiko',cats:[{t:'Wiko',m:['Power U30','View 5 Plus','View 4','Y82','Y62','T50','T3']}]},
    {id:'lg',name:'LG',cats:[{t:'LG',m:['Wing','Velvet','V60','G8X','G8','V50','V40','G7','V30','G6','G5','G4','K52','K42']}]},
    {id:'htc',name:'HTC',cats:[{t:'HTC',m:['U23 Pro','U12+','U11+','U11','HTC 10','One M9','One M8','Desire 21 Pro']}]},
    {id:'alcatel',name:'Alcatel',cats:[{t:'Alcatel',m:['3X','3L','1S','1B','1V','1SE','Go Flip 4']}]}
  ],
  tablet:[
    {id:'apple',name:'Apple',cats:[{t:'iPad Pro',m:['Pro 13" M4','Pro 11" M4','Pro 12.9" M2','Pro 11" M2','Pro 12.9" 2021','Pro 11" 2021','Pro 12.9" 2020','Pro 12.9" 2018']},{t:'Air / Mini',m:['Air 13" M2','Air 11" M2','Air 5','Air 4','Air 3','Mini 7','Mini 6','Mini 5','Mini 4']},{t:'iPad',m:['10e gen','9e gen','8e gen','7e gen','6e gen']}]},
    {id:'samsung',name:'Samsung',cats:[{t:'Tab S',m:['S9 Ultra','S9+','S9','S8 Ultra','S8+','S8','S7+','S7','S6 Lite']},{t:'Tab A',m:['A9+','A9','A8','A7 Lite','A7','A 10.1']}]},
    {id:'lenovo',name:'Lenovo',cats:[{t:'Tab',m:['P12 Pro','P11 Pro','P11','M10 Plus','M10','M8','M7']}]},
    {id:'huawei',name:'Huawei',cats:[{t:'MatePad',m:['Pro 13.2"','11.5"','SE','Air','10.4"']}]}
  ],
  gaming:[
    {id:'ps',name:'PlayStation',cats:[{t:'Consoles',m:['PS5 Pro','PS5 Slim','PS5','PS4 Pro','PS4 Slim','PS4','PS3 Super Slim','PS3 Slim','PS3 Fat','PS2 Slim','PS2 Fat','PS1','PSP 3000','PSP 2000','PSP 1000','PSP Go','PS Vita Slim','PS Vita']},{t:'Manettes',m:['DualSense Edge','DualSense','DualShock 4','DualShock 3','DualShock 2','DualShock 1','Sixaxis']}]},
    {id:'xbox',name:'Xbox',cats:[{t:'Consoles',m:['Series X','Series S','One X','One S','Xbox One','360 E','360 S','Xbox 360','Xbox Classic']},{t:'Manettes',m:['Manette Series','Manette One S','Manette One','Manette 360 Sans Fil','Manette 360 Filaire']}]},
    {id:'nintendo',name:'Nintendo',cats:[{t:'Portables',m:['Switch OLED','Switch Lite','Switch V2','Switch V1','New 3DS XL','New 3DS','3DS XL','3DS','2DS XL','2DS','DSi XL','DSi','DS Lite','DS','GBA SP','GBA','GB Color','GB Pocket','Game Boy']},{t:'Manettes',m:['Pro Controller','Joy-Con Paire','Joy-Con Gauche','Joy-Con Droit']}]}
  ],
  pc:[
    {id:'apple',name:'Apple',cats:[{t:'MacBook Air',m:['Air M3 15"','Air M3 13"','Air M2 15"','Air M2 13"','Air M1','Air 2020','Air 2019']},{t:'MacBook Pro',m:['Pro 16" M3','Pro 14" M3','Pro 16" M2','Pro 14" M2','Pro 13" M2','Pro 13" M1','Pro 16" 2019']},{t:'iMac / Mini',m:['iMac M3 24"','iMac M1 24"','iMac 27" 2020','Mac Mini M2','Mac Mini M1']}]},
    {id:'hp',name:'HP',cats:[{t:'Pavilion',m:['Pavilion 15','Pavilion 14','Pavilion x360']},{t:'EliteBook',m:['840 G10','850 G9','1040']},{t:'Spectre/Envy',m:['Spectre x360 16"','Spectre x360 14"','Envy x360 15"']}]},
    {id:'dell',name:'Dell',cats:[{t:'Inspiron',m:['15 3000','15 5000','14 5000']},{t:'XPS',m:['XPS 15','XPS 13','XPS 17']},{t:'Latitude',m:['5540','7440','9440']}]},
    {id:'lenovo',name:'Lenovo',cats:[{t:'ThinkPad',m:['X1 Carbon','T14','L15','E15']},{t:'IdeaPad/Yoga',m:['IdeaPad 5 Pro','Slim 5','Gaming 3','Yoga 9i','Yoga 7i']}]},
    {id:'asus',name:'Asus',cats:[{t:'ZenBook/Vivo',m:['ZenBook 14 OLED','ZenBook Pro 16X','VivoBook 15','VivoBook S15']},{t:'ROG/TUF',m:['ROG Zephyrus G14','ROG Strix G16','TUF F15','TUF A15']}]},
    {id:'msi',name:'MSI',cats:[{t:'Gaming',m:['Raider GE78','Katana 15','Pulse 15','Stealth 16']},{t:'Creator',m:['Creator Z16','Prestige 14','Modern 15']}]}
  ]
};
var SVC={
  phone:[['📱','Remplacement écran','à partir de 49 €','1h – 24h'],['🔋','Remplacement batterie','à partir de 29 €','30 min'],['📸','Remplacement caméra','à partir de 39 €','1h'],['🔌','Connecteur de charge','à partir de 35 €','1h'],['💧','Dégât des eaux','à partir de 49 €','24h – 48h'],['🖼','Vitre arrière','à partir de 29 €','1h'],['🎤','Micro / Haut-parleur','à partir de 25 €','1h'],['🧹','Nettoyage & diagnostic','Offert','30 min']],
  tablet:[['📟','Remplacement écran','à partir de 79 €','24h – 48h'],['🔋','Remplacement batterie','à partir de 45 €','1h'],['🔌','Connecteur de charge','à partir de 40 €','1h'],['💧','Dégât des eaux','à partir de 59 €','24h – 48h'],['🎤','Haut-parleur / Micro','à partir de 35 €','1h'],['🧹','Nettoyage & diagnostic','Offert','30 min']],
  gaming:[['🕹','Remplacement joystick','à partir de 19 €','30 min'],['🔋','Batterie manette','à partir de 15 €','30 min'],['🖼','Remplacement coque','à partir de 25 €','1h'],['💿','Remplacement lecteur','à partir de 60 €','24h'],['❄️','Nettoyage console','à partir de 40 €','1h'],['🧹','Nettoyage manette','10 €','30 min'],['🔍','Diagnostic','Offert','30 min']],
  pc:[['🖥','Remplacement écran','à partir de 90 €','24h – 48h'],['🔋','Remplacement batterie','à partir de 59 €','1h'],['⌨️','Remplacement clavier','à partir de 59 €','1h'],['💾','Remplacement SSD / HDD','à partir de 49 €','1h'],['❄️','Pâte thermique','à partir de 39 €','1h'],['🔌','Connecteur de charge','à partir de 55 €','24h'],['🔍','Diagnostic','Offert','30 min']]
};

var MOD_SUBS={
  nintendo:[['🟩','Game Boy','gameboy'],['📺','DS / 3DS','ds'],['🔴','Switch','switch']],
  sony:[['🎮','PSP','psp'],['📺','PS Vita','psvita']],
  microsoft:[['🟢','Xbox 360','xbox360']],
  other:[['🕹','WonderSwan','wonderswan'],['🕹','Neo Geo Pocket','neogeo']]
};
var MOD_MODELS={
  gameboy:['Game Boy','Game Boy Pocket','Game Boy Color','Game Boy Advance','Game Boy Advance SP'],
  ds:['DS','DS Lite','DSi','DSi XL','2DS','3DS','3DS XL','New 2DS XL','New 3DS','New 3DS XL'],
  switch:['Switch V1 (non patchée)','Switch V2 (XKJ, patchée)','Switch Lite','Switch OLED'],
  psp:['PSP 1000','PSP 2000','PSP 3000','PSP Go'],
  psvita:['PS Vita','PS Vita Slim'],
  xbox360:['Xbox 360','Xbox 360 S','Xbox 360 E'],
  wonderswan:['WonderSwan','WonderSwan Color'],
  neogeo:['Neo Geo Pocket','Neo Geo Pocket Color']
};
var MOD_INFO={
  'Game Boy':['Écran IPS + coque custom','à partir de 45 €'],'Game Boy Pocket':['Écran IPS + coque custom','à partir de 45 €'],'Game Boy Color':['Écran IPS + coque custom','à partir de 50 €'],'Game Boy Advance':['Écran IPS + coque custom','à partir de 55 €'],'Game Boy Advance SP':['Écran IPS + coque custom','à partir de 55 €'],
  'DS':['Cartouche modifiée + carte SD','à partir de 35 €'],'DS Lite':['Cartouche modifiée + carte SD','à partir de 35 €'],'DSi':['Firmware + carte SD','à partir de 30 €'],'DSi XL':['Firmware + carte SD','à partir de 30 €'],'2DS':['Firmware + carte SD','à partir de 30 €'],'3DS':['Firmware + carte SD','à partir de 30 €'],'3DS XL':['Firmware + carte SD','à partir de 30 €'],'New 2DS XL':['Firmware + carte SD','à partir de 30 €'],'New 3DS':['Firmware + carte SD','à partir de 30 €'],'New 3DS XL':['Firmware + carte SD','à partir de 30 €'],
  'Switch V1 (non patchée)':['Firmware + pack de clés de déblocage + carte SD','à partir de 60 €','sw','v1'],'Switch V2 (XKJ, patchée)':['Installation puce PicoFly + firmware + carte SD','à partir de 90 €','sw'],'Switch Lite':['Installation puce PicoFly + firmware + carte SD','à partir de 90 €','sw'],'Switch OLED':['Installation puce PicoFly + firmware + carte SD','à partir de 100 €','sw'],
  'PSP 1000':['Firmware + carte SD + batterie neuve','à partir de 35 €'],'PSP 2000':['Firmware + carte SD + batterie neuve','à partir de 35 €'],'PSP 3000':['Firmware + carte SD + batterie neuve','à partir de 35 €'],'PSP Go':['Firmware','à partir de 25 €'],'PS Vita':['Firmware + carte SD et adaptateur','à partir de 40 €'],'PS Vita Slim':['Firmware + carte SD et adaptateur','à partir de 40 €'],
  'Xbox 360':['Modification firmware lecteur (jeux originaux requis)','à partir de 40 €'],'Xbox 360 S':['Modification firmware lecteur (jeux originaux requis)','à partir de 40 €'],'Xbox 360 E':['Modification firmware lecteur (jeux originaux requis)','à partir de 40 €'],
  'WonderSwan':['Mod écran / batterie','à partir de 40 €'],'WonderSwan Color':['Mod écran / batterie','à partir de 45 €'],'Neo Geo Pocket':['Mod écran / batterie','à partir de 45 €'],'Neo Geo Pocket Color':['Mod écran / batterie','à partir de 50 €']
};
var MOD_NAMES={nintendo:'🔴 Nintendo',sony:'🎮 Sony',microsoft:'🟢 Microsoft',other:'🕹 Autres portables'};

/* ─── Pièces & prix par type (repris du v96) ─── */
var PE=[['neufOrig','Neuf d\'origine'],['neufComp','Neuf compatible'],['occ','Occasion'],['hs','HS']];
var PIECES={
  Manette:[['Joystick gauche',{neufOrig:9,neufComp:6,occ:4,hs:1}],['Joystick droit',{neufOrig:9,neufComp:6,occ:4,hs:1}],['Gâchette gauche',{neufOrig:8,neufComp:5,occ:3,hs:1}],['Gâchette droite',{neufOrig:8,neufComp:5,occ:3,hs:1}],['Coque',{neufOrig:12,neufComp:8,occ:5,hs:1}],['Boutons ABXY',{neufOrig:6,neufComp:4,occ:2,hs:1}],['Batterie',{neufOrig:14,neufComp:9,occ:6,hs:2}]],
  Console:[['Ventilateur',{neufOrig:25,neufComp:18,occ:10,hs:2}],['Lecteur disque',{neufOrig:50,neufComp:35,occ:20,hs:3}],['Coque',{neufOrig:30,neufComp:22,occ:12,hs:2}],['Alimentation',{neufOrig:40,neufComp:30,occ:18,hs:3}],['SSD',{neufOrig:60,neufComp:45,occ:25,hs:3}]],
  Smartphone:[['Écran',{neufOrig:80,neufComp:55,occ:30,hs:3}],['Batterie',{neufOrig:35,neufComp:25,occ:12,hs:2}],['Connecteur USB',{neufOrig:28,neufComp:20,occ:10,hs:2}],['Haut-parleur',{neufOrig:25,neufComp:18,occ:8,hs:1}]],
  'PC / Mac':[['Batterie',{neufOrig:90,neufComp:65,occ:35,hs:3}],['Écran',{neufOrig:160,neufComp:120,occ:60,hs:5}],['Clavier',{neufOrig:60,neufComp:45,occ:22,hs:2}]]
};
/* Correspondance catégorie réparation -> jeu de pièces */
var REP_PIECES_CAT={phone:'Smartphone',tablet:'Smartphone',gaming:'Manette',pc:'PC / Mac'};
