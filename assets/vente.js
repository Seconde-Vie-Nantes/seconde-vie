/* ════════════════════════════════════════════════
   SECONDE VIE — Vente V1 (logique boutique)
   ════════════════════════════════════════════════ */

var SALE_BRANDS={Manette:['PlayStation','Xbox','Nintendo'],Console:['PlayStation','Xbox','Nintendo'],Smartphone:['iPhone','Samsung']};
var PS_FALLBACK='https://media.direct.playstation.com/is/image/psdglobal/FallbackImage';
var PRICE_KEYS=['neuf','mod','recA','recB','recC','occ'];

function getBrand(a){ if(a&&a.brand)return a.brand; return brandFromTitle(a&&a.title); }
function brandFromTitle(t){
  if(!t)return null;
  if(/iphone/i.test(t))return 'iPhone';
  if(/samsung|galaxy/i.test(t))return 'Samsung';
  if(/ps5|ps4|ps3|ps2|ps1|playstation|dualsense|dualshock/i.test(t))return 'PlayStation';
  if(/xbox/i.test(t))return 'Xbox';
  if(/nintendo|switch/i.test(t))return 'Nintendo';
  return null;
}
function bClass(b){return b?'brand-'+b.toLowerCase().replace(/[^a-z0-9]/g,''):'';}
/* couleurs à afficher en boutique : 1re version si versions, sinon colors */
function displayColors(a){
  if(a.versions&&a.versions.length)return normColors(a.versions[0].colors);
  return normColors(a.colors);
}
/* prix mini tous grades / toutes couleurs / toutes versions confondus */
function minPrice(a){
  var m=null;
  function scan(cols){normColors(cols).forEach(function(c){PRICE_KEYS.forEach(function(k){var v=c.prix&&c.prix[k];if(v&&(m===null||v<m))m=v;});});}
  if(a.versions&&a.versions.length)a.versions.forEach(function(v){scan(v.colors);});
  else scan(a.colors);
  return m;
}
function bestPrice(a){var mp=minPrice(a);return mp===null?99999:mp;}
function galleryImgs(a){var dc=displayColors(a),c=dc.length?dc[0]:null;return (c&&c.imgs&&c.imgs.length>1)?c.imgs:[];}
function firstImg(a){var dc=displayColors(a),c=dc.length?dc[0]:null;if(c&&c.imgs&&c.imgs.length)return c.imgs[0];if(/playstation|dualsense|ps5|ps4/i.test((a.brand||'')+(a.title||'')))return PS_FALLBACK;return null;}
function normColors(arr){
  if(!arr)return [];
  return arr.map(function(c){
    if(typeof c==='string')return {name:c,hex:'#cccccc',imgs:[],imgsMod:[],prix:{}};
    return {name:c.name,hex:c.hex||'#cccccc',imgs:(c.imgs||[]).slice(),imgsMod:(c.imgsMod||[]).slice(),prix:c.prix||{}};
  });
}
function escapeHtml(s){return (s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function slugify(s){return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');}

/* \u2500\u2500\u2500 Appareils import\u00e9s depuis Supabase (base appareils du r\u00e9parateur) \u2500\u2500\u2500
   dbArts est fusionn\u00e9 avec arts au moment du rendu (voir render()).
   DB_OVERLAP \u00e9vite les doublons pour les appareils d\u00e9j\u00e0 \u00e9crits en dur
   dans data.js : au lieu d'ajouter une 2e carte, on tague l'article du
   site avec _inStock pour afficher un petit indicatif. */
var SUPABASE_URL='https://bagucelglclcssoclyaw.supabase.co';
var SUPABASE_KEY='sb_publishable_AMjguQV7hN0iXFLhhUhIiw_kgsK9B3O';
/* cl\u00e9 = appareil_base_id de l'appareil d\u00e9j\u00e0 \u00e9crit en dur dans data.js */
/* Laissé vide : un appareil réel (prix/stock réels) ne doit jamais être
   masqué au profit d'une fiche de démonstration figée dans data.js. */
var DB_OVERLAP={};
var DB_CAT_MAP={'Manette':'Manette','Console':'Console','T\u00e9l\u00e9phone':'Smartphone','Smartphone':'Smartphone','Tablette':'Smartphone','Ordinateur':'PC / Mac','PC':'PC / Mac','PC portable':'PC / Mac','Jeu':'Jeu vid\u00e9o','Enceinte':'Enceinte'};
var dbArts=[];
function dbCatFor(appareil){return DB_CAT_MAP[appareil]||'Accessoire';}
/* Fusionne toutes les lignes stock_appareils d'un m\u00eame appareil_base_id
   (une ligne par couleur \u00d7 \u00e9tat de vente) en UNE seule carte article,
   avec un vrai s\u00e9lecteur de grades (comme les articles \u00e9crits en dur) :
   - un \u00e9tat n'est propos\u00e9 \u00e0 l'achat que s'il a un prix ET un stock > 0
     (qte - res > 0) \u2014 sinon il appara\u00eet \u00ab Indisponible \u00bb, sans bloquer
     les autres \u00e9tats/couleurs du m\u00eame appareil.
   - un appareil dont AUCUN \u00e9tat n'a jamais re\u00e7u de prix n'est pas
     affich\u00e9 du tout (\u00e9vite les fiches fant\u00f4mes pour le stock qui
     attend encore d'\u00eatre tarif\u00e9 c\u00f4t\u00e9 \u00ab Gestion des appareils \u00bb). */
/* Couleurs officielles (nom + hex) saisies côté « Gestion des appareils »,
   indexées par appareil_base_id — alimenté par loadDbArts(). Permet aux
   pastilles de couleur de la boutique d'afficher la vraie teinte au lieu
   d'un gris générique, sans dupliquer cette donnée ailleurs. */
var BASE_COULEURS={};
function nzLoc(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function hexForCouleur(baseId,cname){
  var list=BASE_COULEURS[baseId];
  if(!list||!list.length)return '#cccccc';
  var n=nzLoc(cname);
  var m=list.find(function(c){return nzLoc(c.nom)===n;});
  return (m&&m.hex)||'#cccccc';
}
function dbGroupToArticle(baseId,rows){
  var r0=rows[0];
  var everPriced=rows.some(function(r){return r.prix_vente!=null;});
  if(!everPriced)return null;
  var colorsMap={},order=[];
  rows.forEach(function(r){
    var cname=r.couleur||'Unique';
    if(!colorsMap[cname]){colorsMap[cname]={name:cname,hex:hexForCouleur(baseId,cname),imgs:[],imgsMod:[],prix:{}};order.push(cname);}
    var c=colorsMap[cname];
    if(Array.isArray(r.photos)&&r.photos.length&&!c.imgs.length)c.imgs=r.photos;
    var dispo=r.prix_vente!=null&&((r.qte||0)-(r.res||0))>0;
    if(dispo)c.prix[r.etat_vente]=r.prix_vente;
  });
  var colors=order.map(function(k){return colorsMap[k];});
  var sold=colors.every(function(c){return !Object.keys(c.prix).length;});
  var title=[r0.appareil,r0.modele].filter(Boolean).join(' ');
  return {id:'db_'+baseId,title:title,cat:dbCatFor(r0.appareil),brand:r0.categorie,
    colors:colors,sold:sold,vedette:false,draft:false,_fromDb:true,desc:r0.description||undefined};
}
/* Ajoute à un article les couleurs du catalogue (photos) qui n'ont pas
   déjà une couleur du même nom (venant du stock réel avec prix), puis
   recalcule "sold" : un appareil reste marqué Rupture de stock tant
   qu'AUCUNE de ses couleurs n'a de prix disponible. */
function mergeCatalogueRow(art,r){
  var cname=r.couleur||'Unique';
  var already=art.colors.some(function(c){return c.name===cname;});
  if(!already)art.colors.push({name:cname,hex:hexForCouleur(r.appareil_base_id,cname),imgs:Array.isArray(r.photos)?r.photos:[],imgsMod:[],prix:{}});
}
function catalogueRowToArticle(r){
  var title=[r.type,r.modele].filter(Boolean).join(' ');
  return {id:'db_'+r.appareil_base_id,title:title,cat:dbCatFor(r.type),brand:r.marque,
    colors:[],sold:true,vedette:false,draft:false,_fromDb:true,desc:r.description||undefined};
}
function loadDbArts(){
  Promise.all([
    fetch(SUPABASE_URL+'/rest/v1/boutique_appareils?select=*',{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];}),
    /* Tout le catalogue d'appareils (base_appareils + photos), même sans
       prix ni stock : la boutique reste fournie, avec une mention
       « Rupture de stock » plutôt qu'une absence totale. Un nouvel
       appareil ajouté côté réparateur (avec ses photos) apparaît donc
       ici automatiquement, sans rien à republier. */
    fetch(SUPABASE_URL+'/rest/v1/boutique_catalogue?select=*',{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];}),
    /* Couleurs officielles (nom + hex) de chaque modèle, pour que les
       pastilles de couleur affichent la vraie teinte plutôt qu'un gris
       générique (voir BASE_COULEURS / hexForCouleur ci-dessus). */
    fetch(SUPABASE_URL+'/rest/v1/appareils_base?select=id,couleur',{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];})
  ]).then(function(results){
    var liveRows=results[0],catalogRows=results[1],baseRows=results[2];
    BASE_COULEURS={};
    (baseRows||[]).forEach(function(b){
      if(!b.couleur)return;
      try{var list=JSON.parse(b.couleur);if(Array.isArray(list))BASE_COULEURS[b.id]=list;}catch(e){}
    });
    dbArts=[];
    var byId={},groups={},order=[];
    liveRows.forEach(function(r){
      var key=r.appareil_base_id||('row_'+r.id);
      if(!groups[key]){groups[key]=[];order.push(key);}
      groups[key].push(r);
    });
    order.forEach(function(key){
      var art=dbGroupToArticle(key,groups[key]);
      if(art){dbArts.push(art);if(key.indexOf('row_')!==0)byId[key]=art;}
    });
    catalogRows.forEach(function(r){
      if(!r.appareil_base_id)return;
      var art=byId[r.appareil_base_id];
      if(!art){art=catalogueRowToArticle(r);dbArts.push(art);byId[r.appareil_base_id]=art;}
      mergeCatalogueRow(art,r);
    });
    dbArts.forEach(function(art){art.sold=art.colors.every(function(c){return !Object.keys(c.prix).length;});});
    render();renderSections();
  });
}

/* données : localStorage (aperçu admin) sinon valeurs du fichier
   DATA_VERSION : si tu changes les articles du fichier, incrémente
   ce numéro dans data.js pour ignorer l'ancien cache du navigateur. */
var arts;
(function(){
  try{
    var savedV=localStorage.getItem('sv_version');
    var saved=localStorage.getItem('sv_arts');
    if(saved && String(savedV)===String(DATA_VERSION)){arts=JSON.parse(saved);}
    else{arts=DEF.slice();localStorage.removeItem('sv_arts');}
  }catch(e){arts=DEF.slice();}
})();
function saveArts(){try{localStorage.setItem('sv_arts',JSON.stringify(arts));localStorage.setItem('sv_version',String(DATA_VERSION));}catch(e){}}
function clearPreview(){try{localStorage.removeItem('sv_arts');localStorage.removeItem('sv_version');}catch(e){}arts=DEF.slice();render();alert('Aperçu réinitialisé avec les articles du fichier.');}

var filter='all',brandFilter='all',sortMode='none',q='';
var photoOnly=false,hideSold=false,admin=false,editId=null,curColors=[];

/* Catégories de la barre + types masquables */
var CAT_LIST=[['all','Tout voir'],['Manette','Manettes'],['Console','Consoles'],['Smartphone','Smartphones'],['PC / Mac','PC & Mac'],['Jeu vidéo','Jeux'],['Enceinte','Enceintes'],['Accessoire','Accessoires']];
var hiddenCats=[];
(function(){
  try{var h=localStorage.getItem('sv_hidden');if(h)hiddenCats=JSON.parse(h);else if(typeof HIDDEN_CATS!=='undefined')hiddenCats=HIDDEN_CATS.slice();}
  catch(e){hiddenCats=(typeof HIDDEN_CATS!=='undefined')?HIDDEN_CATS.slice():[];}
})();
function saveHidden(){try{localStorage.setItem('sv_hidden',JSON.stringify(hiddenCats));}catch(e){}}
function isCatHidden(c){return hiddenCats.indexOf(c)>=0;}
function toggleCatHidden(c){var k=hiddenCats.indexOf(c);if(k<0)hiddenCats.push(c);else hiddenCats.splice(k,1);saveHidden();renderCatbar();render();}
function renderCatbar(){
  var box=document.getElementById('catbarIn');if(!box)return;box.innerHTML='';
  CAT_LIST.forEach(function(c){
    var key=c[0],label=c[1];
    // les pseudo-catégories vedette/all ne se masquent pas
    var masquable=(key!=='vedette'&&key!=='all');
    if(masquable&&isCatHidden(key)&&!admin)return; // caché côté client
    var wrap=document.createElement('span');wrap.style.cssText='display:inline-flex;align-items:center;position:relative';
    var btn=document.createElement('button');btn.className='cat'+(filter===key?' is-active':'')+((masquable&&isCatHidden(key))?' is-hidden-cat':'');
    btn.setAttribute('data-f',key);btn.textContent=label;
    btn.onclick=function(){setFilter(key,btn);};
    wrap.appendChild(btn);
    box.appendChild(wrap);
  });
}

/* ════════════ RAYONS DE LA PAGE D'ACCUEIL (carrousel + grille par rayon) ════════════
   Chaque rayon = {id, titre, categorie, marque, modele, ordre}, stocké dans la table
   Supabase "boutique_sections" (commune à tout le site, modifiable par les réparateurs
   via le panneau "Disposition de la boutique"). L'Accueil (hero) et la Boutique
   complète (catbar + grille avec filtres) restent fixes, seuls les rayons entre les
   deux sont ajoutables / réordonnables / supprimables. */
var BOUTIQUE_SECTIONS=[];
function loadBoutiqueSections(){
  return fetch(SUPABASE_URL+'/rest/v1/boutique_sections?select=*&order=ordre.asc',
    {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}})
    .then(function(res){return res.ok?res.json():[];})
    .then(function(rows){BOUTIQUE_SECTIONS=rows||[];renderSections();if(admin)renderSectionsAdmin();})
    .catch(function(){/* silencieux : la page reste utilisable sans les rayons */});
}
function sectionMatches(a,sec){
  if(sec.categorie&&a.cat!==sec.categorie)return false;
  if(sec.marque&&(getBrand(a)||'').toLowerCase()!==sec.marque.toLowerCase())return false;
  if(sec.modele&&(a.title||'').toLowerCase().indexOf(sec.modele.toLowerCase())<0)return false;
  return true;
}
function articlesForSection(sec){
  return arts.concat(dbArts).filter(function(a){
    if(!admin&&isCatHidden(a.cat))return false;
    return sectionMatches(a,sec);
  });
}
function sectionCarouselHtml(sec,list){
  if(!list.length)return '';
  return '<div class="sec-cf-wrap">'+
    '<div class="sec-cf-stage" id="secCfStage-'+sec.id+'"><div class="sec-cf-track" id="secCfTrack-'+sec.id+'"></div></div>'+
    '<div class="sec-cf-dots" id="secCfDots-'+sec.id+'"></div>'+
    '</div>';
}
function sectionHtml(sec){
  var list=articlesForSection(sec);
  if(!list.length)return '';
  var shown=list.slice(0,8);
  var h='<section class="shop-section wrap" id="sec-'+sec.id+'">';
  h+='<div class="sec-head"><h3>Carousel lié à '+escapeHtml(sec.titre)+' sélection</h3></div>';
  h+=sectionCarouselHtml(sec,list);
  h+='<div class="sec-head"><h3>'+escapeHtml(sec.titre)+'</h3></div>';
  h+='<div class="grid sec-grid">'+shown.map(articleCardHtml).join('')+'</div>';
  h+='<button type="button" class="sec-more" onclick="goToSection(\''+sec.id+'\')">Voir plus →</button>';
  h+='</section>';
  return h;
}
function renderSections(){
  var box=document.getElementById('sectionsBox');if(!box)return;
  // on stoppe les boucles d'animation des carrousels existants avant de les détruire
  // (sinon chaque re-rendu (vente marquée, admin, etc.) empile des requestAnimationFrame
  // orphelins qui continuent de tourner pour rien sur des éléments détachés du DOM).
  var oldStages=box.querySelectorAll('.sec-cf-stage');
  for(var i=0;i<oldStages.length;i++)if(oldStages[i]._rafId)cancelAnimationFrame(oldStages[i]._rafId);
  box.innerHTML=BOUTIQUE_SECTIONS.map(sectionHtml).join('');
  BOUTIQUE_SECTIONS.forEach(function(sec){
    var list=articlesForSection(sec).slice(0,10);
    var items=list.map(function(a){
      return {img:firstImg(a),title:a.title,price:minPrice(a),href:'article.html?id='+encodeURIComponent(a.id)};
    });
    initMiniCoverflow(sec.id,items);
  });
}
/* ─── Mini-carrousel "coverflow" des rayons ───
   Reprend EXACTEMENT le fonctionnement du gros carrousel du hero (même
   transformation 3D en fonction d'un offset continu, même ressort amorti qui
   amène toujours la carte visée pile en face sans jamais s'arrêter net, même
   glisser à la souris/au doigt borné à une carte de part et d'autre, mêmes
   points de navigation), seulement à une échelle réduite et sans le panneau
   de description ni le zoom plein écran (pas de place pour ça dans un petit
   rayon) : cliquer sur la carte déjà centrée ouvre directement sa fiche
   article, comme n'importe quel lien du site. */
function initMiniCoverflow(id,items){
  var stage=document.getElementById('secCfStage-'+id),track=document.getElementById('secCfTrack-'+id),dotsBox=document.getElementById('secCfDots-'+id);
  if(!stage||!track||!dotsBox||!items.length)return;
  var n=items.length,slideEls=[];
  var position=0,target=null,springV=0;
  var dragging=false,lastX=0,dragBase=0,totalMoved=0;

  function shortestOffset(i,pos){var o=i-pos;o=((o%n)+n)%n;if(o>n/2)o-=n;return o;}
  function jumpTo(i){var diff=i-position;diff=((diff%n)+n)%n;if(diff>n/2)diff-=n;springV=0;target=position+diff;}

  var EDGE=Math.max(n/2,0.5);
  var isWide=window.innerWidth>860;
  window.addEventListener('resize',function(){isWide=window.innerWidth>860;});

  function render(){
    var activeIdx=((Math.round(position)%n)+n)%n;
    var txMult=isWide?150:100,scaleBase=isWide?1.05:1.16,scaleFall=isWide?0.5:0.78;
    for(var i=0;i<slideEls.length;i++){
      var el=slideEls[i],offset=shortestOffset(i,position),abs=Math.abs(offset);
      var t=n>1?Math.min(abs/EDGE,1):0;
      var tx=offset*txMult,tz=-abs*80,rotY=-offset*20,scale=scaleBase-t*scaleFall;
      el.style.transform='translate(-50%,-50%) translateX('+tx+'px) translateZ('+tz+'px) rotateY('+rotY+'deg) scale('+scale+')';
      el.style.opacity=t<0.07?'1':String(Math.max(0,Math.pow(1-t,0.6)));
      el.style.zIndex=String(Math.round(100-abs*10));
      el.style.pointerEvents=t<0.97?'auto':'none';
      if(t>0.85){if(el.style.filter)el.style.filter='';}
      else{
        var shadowOpac=Math.max(0,0.3*(1-t)),shadowBlur=16-Math.min(abs,3)*2,shadowY=10+abs*1.5;
        el.style.filter='drop-shadow(0 '+shadowY+'px '+shadowBlur+'px rgba(30,46,20,'+shadowOpac+'))';
      }
    }
    var dots=dotsBox.querySelectorAll('.sec-cf-dot');
    for(var d=0;d<dots.length;d++)dots[d].classList.toggle('on',d===activeIdx);
  }

  var SPRING_K=0.00016,SPRING_D=0.0105;
  function tick(ts){
    if(tick._last==null)tick._last=ts;
    var dt=Math.min(32,ts-tick._last);tick._last=ts;
    if(!dragging&&target!=null){
      var diff=position-target;
      springV+=(-SPRING_K*diff-SPRING_D*springV)*dt;
      position+=springV*dt;
      if(Math.abs(diff)<0.0012&&Math.abs(springV)<0.00035){position=target;target=null;springV=0;}
    }
    render();
    stage._rafId=requestAnimationFrame(tick);
  }

  items.forEach(function(item,i){
    var el=document.createElement('div');el.className='sec-cf-slide';
    var img=document.createElement('img');img.src=item.img||'';img.alt=item.title;img.loading='lazy';
    if(!item.img)img.style.display='none';
    el.appendChild(img);
    var cap=document.createElement('div');cap.className='sec-cf-cap';
    cap.innerHTML='<div class="sec-cf-t">'+escapeHtml(item.title)+'</div>'+(item.price!=null?'<div class="sec-cf-p">'+item.price+' €</div>':'');
    el.appendChild(cap);
    track.appendChild(el);
    slideEls.push(el);
    var dot=document.createElement('button');dot.type='button';dot.className='sec-cf-dot'+(i===0?' on':'');
    dot.addEventListener('click',function(){jumpTo(i);});
    dotsBox.appendChild(dot);
  });
  if(n<=1)dotsBox.style.display='none';
  render();
  requestAnimationFrame(tick);

  stage.addEventListener('pointerdown',function(e){
    dragging=true;target=null;springV=0;lastX=e.clientX;totalMoved=0;dragBase=position;
    stage.classList.add('dragging');stage.setPointerCapture(e.pointerId);
  });
  var DRAG_DIV=420;
  stage.addEventListener('pointermove',function(e){
    if(!dragging)return;
    var dx=e.clientX-lastX;totalMoved+=Math.abs(dx);
    var raw=position-dx/DRAG_DIV;
    position=Math.max(dragBase-1,Math.min(dragBase+1,raw));
    lastX=e.clientX;
  });
  function endDrag(wasTap,tapX,tapY){
    if(!dragging)return;
    dragging=false;stage.classList.remove('dragging');
    if(totalMoved<10){
      springV=0;target=Math.round(position);
      if(wasTap){
        var el=document.elementFromPoint(tapX,tapY);
        var slideEl=el&&el.closest?el.closest('.sec-cf-slide'):null;
        var idx=slideEl?slideEls.indexOf(slideEl):-1;
        if(idx>-1){
          var activeIdx=((Math.round(position)%n)+n)%n;
          if(idx===activeIdx){if(items[idx].href)location.href=items[idx].href;}
          else jumpTo(idx);
        }
      }
    }else{
      var moveDiff=position-dragBase;
      var dir=moveDiff>0.0008?1:(moveDiff<-0.0008?-1:0);
      springV=0;target=dragBase+dir;
    }
  }
  stage.addEventListener('pointerup',function(e){endDrag(true,e.clientX,e.clientY);});
  stage.addEventListener('pointercancel',function(){endDrag(false);});
}
function goToSection(id){
  var sec=null;for(var i=0;i<BOUTIQUE_SECTIONS.length;i++)if(BOUTIQUE_SECTIONS[i].id===id){sec=BOUTIQUE_SECTIONS[i];break;}
  if(!sec)return;
  filter=sec.categorie||'all';
  brandFilter=sec.marque||'all';
  q=(sec.modele||'').toLowerCase();
  var si=document.querySelector('.search input[type="search"]');if(si)si.value=sec.modele||'';
  renderCatbar();render();
  var target=document.getElementById('boutique-complete');
  if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ─── Panneau admin "Disposition de la boutique" ─── */
function openSectionsPanel(){renderSectionsAdmin();openOverlay('sectionsOverlay');}
function renderSectionsAdmin(){
  var box=document.getElementById('secList');if(!box)return;
  if(!BOUTIQUE_SECTIONS.length){box.innerHTML='<li class="sec-row sec-empty">Aucun rayon pour l\'instant.</li>';return;}
  box.innerHTML=BOUTIQUE_SECTIONS.map(function(sec){
    var filtre=[sec.categorie,sec.marque,sec.modele].filter(Boolean).join(' · ')||'Tous les articles';
    return '<li class="sec-row" draggable="true" data-id="'+sec.id+'" ondragstart="secDragStart(event)" ondragover="secDragOver(event)" ondrop="secDrop(event)" ondragend="secDragEnd(event)">'+
      '<span class="sec-handle" title="Glisser pour réordonner">☰</span>'+
      '<span class="sec-row-title">'+escapeHtml(sec.titre)+'<span class="sec-row-filtre">'+escapeHtml(filtre)+'</span></span>'+
      '<button type="button" class="iconbtn" title="Modifier" onclick="openSectionForm(\''+sec.id+'\')">✏️</button>'+
      '<button type="button" class="iconbtn" title="Supprimer" onclick="deleteSection(\''+sec.id+'\')">🗑️</button>'+
      '</li>';
  }).join('');
}
var SEC_DRAG_ID=null;
function secDragStart(e){SEC_DRAG_ID=e.currentTarget.dataset.id;e.currentTarget.classList.add('is-dragging');}
function secDragOver(e){e.preventDefault();}
function secDragEnd(e){e.currentTarget.classList.remove('is-dragging');}
function secDrop(e){
  e.preventDefault();
  var overId=e.currentTarget.dataset.id;
  if(!SEC_DRAG_ID||overId===SEC_DRAG_ID)return;
  var from=-1,to=-1;
  for(var i=0;i<BOUTIQUE_SECTIONS.length;i++){
    if(BOUTIQUE_SECTIONS[i].id===SEC_DRAG_ID)from=i;
    if(BOUTIQUE_SECTIONS[i].id===overId)to=i;
  }
  if(from<0||to<0)return;
  var moved=BOUTIQUE_SECTIONS.splice(from,1)[0];
  BOUTIQUE_SECTIONS.splice(to,0,moved);
  renderSectionsAdmin();renderSections();
  persistSectionOrder();
}
function persistSectionOrder(){
  var session=readRepairerSession();if(!session)return;
  BOUTIQUE_SECTIONS.forEach(function(sec,i){
    sec.ordre=i+1;
    fetch(SUPABASE_URL+'/rest/v1/boutique_sections?id=eq.'+encodeURIComponent(sec.id),{
      method:'PATCH',
      headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'return=minimal'},
      body:JSON.stringify({ordre:sec.ordre})
    }).catch(function(){});
  });
}
function openSectionForm(id){
  var sec=null;if(id)for(var i=0;i<BOUTIQUE_SECTIONS.length;i++)if(BOUTIQUE_SECTIONS[i].id===id)sec=BOUTIQUE_SECTIONS[i];
  document.getElementById('secFormTitle').textContent=sec?'Modifier le rayon':'Nouveau rayon';
  document.getElementById('sf_id').value=sec?sec.id:'';
  document.getElementById('sf_titre').value=sec?sec.titre:'';
  document.getElementById('sf_cat').value=sec?(sec.categorie||''):'';
  document.getElementById('sf_marque').value=sec?(sec.marque||''):'';
  document.getElementById('sf_modele').value=sec?(sec.modele||''):'';
  openOverlay('sectionFormOverlay');
}
function saveSectionForm(){
  var session=readRepairerSession();
  if(!session){alert('Session expirée, reconnecte-toi en tant que réparateur.');return;}
  var id=document.getElementById('sf_id').value;
  var titre=document.getElementById('sf_titre').value.trim();
  if(!titre){alert('Donne un nom au rayon.');return;}
  var payload={
    titre:titre,
    categorie:document.getElementById('sf_cat').value||null,
    marque:document.getElementById('sf_marque').value.trim()||null,
    modele:document.getElementById('sf_modele').value.trim()||null
  };
  var headers={apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'};
  var req;
  if(id){
    req=fetch(SUPABASE_URL+'/rest/v1/boutique_sections?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:Object.assign({Prefer:'return=representation'},headers),body:JSON.stringify(payload)});
  }else{
    payload.ordre=(BOUTIQUE_SECTIONS.reduce(function(m,s){return Math.max(m,s.ordre||0);},0))+1;
    req=fetch(SUPABASE_URL+'/rest/v1/boutique_sections',{method:'POST',headers:Object.assign({Prefer:'return=representation'},headers),body:JSON.stringify(payload)});
  }
  req.then(function(res){return res.ok?res.json():Promise.reject(res);})
    .then(function(){closeOverlay('sectionFormOverlay');return loadBoutiqueSections();})
    .catch(function(){alert('Impossible d\'enregistrer ce rayon.');});
}
function deleteSection(id){
  var session=readRepairerSession();if(!session)return;
  if(!confirm('Supprimer ce rayon de la page d\'accueil ?'))return;
  fetch(SUPABASE_URL+'/rest/v1/boutique_sections?id=eq.'+encodeURIComponent(id),{
    method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}
  }).then(function(){return loadBoutiqueSections();}).catch(function(){});
}

var curVersions=[{desc:'',colors:[]}],curVerIndex=0; // chaque version: {desc, colors:[...]}

/* ─── Grille ─── */
function render(){
  var grid=document.getElementById('grid'),list=[],allArts=arts.concat(dbArts);
  for(var i=0;i<allArts.length;i++){
    var a=allArts[i];
    if(!admin&&isCatHidden(a.cat))continue; // type masqué côté client
    if(filter==='vedette'&&!a.vedette)continue;
    if(filter!=='vedette'&&filter!=='all'&&a.cat!==filter)continue;
    if(brandFilter!=='all'&&getBrand(a)!==brandFilter)continue;
    if(q&&a.title.toLowerCase().indexOf(q)<0)continue;
    if(photoOnly&&!firstImg(a))continue;
    if(hideSold&&a.sold)continue;
    list.push(a);
  }
  var titles={vedette:'Sélectionné pour vous',all:'Tous les articles',Smartphone:'Smartphones','PC / Mac':'PC & Mac',Console:'Consoles',Manette:'Manettes','Jeu vidéo':'Jeux',Enceinte:'Enceintes',Accessoire:'Accessoires'};
  document.getElementById('shopTitle').innerHTML=(titles[filter]||'Articles')+' <span class="count">('+list.length+')</span>';

  if(sortMode==='price-asc')list.sort(function(a,b){return bestPrice(a)-bestPrice(b);});
  else if(sortMode==='price-desc')list.sort(function(a,b){return bestPrice(b)-bestPrice(a);});
  else if(sortMode==='name-asc')list.sort(function(a,b){return a.title.localeCompare(b.title,'fr');});
  else if(sortMode==='name-desc')list.sort(function(a,b){return b.title.localeCompare(a.title,'fr');});

  renderSubBrands();

  if(!list.length){grid.innerHTML='<div class="empty"><div class="big">🌿</div><p>Aucun article ne correspond.</p></div>';return;}

  var h='';
  for(var i=0;i<list.length;i++)h+=articleCardHtml(list[i]);
  grid.innerHTML=h;
}

/* Carte produit (grille boutique complète ET rayons de la page d'accueil) */
function articleCardHtml(a){
  var img=firstImg(a),mp=minPrice(a),brand=getBrand(a);
  var psFallback=img===PS_FALLBACK;
  var h='<a class="card" href="article.html?id='+encodeURIComponent(a.id)+'">';
  var scrubImgs=galleryImgs(a);
  h+='<div class="card-media'+(scrubImgs.length>1?' has-scrub':'')+'"'+(psFallback?' style="background:transparent"':'')+'>';
  if(scrubImgs.length>1){
    h+='<div class="scrub-stack">';
    scrubImgs.forEach(function(src,si){h+='<img class="scrub-slide'+(si===0?' is-on':'')+'" src="'+src+'" alt="'+escapeHtml(a.title)+'">';});
    h+='</div>';
  }else{
    h+=img?'<img src="'+img+'" alt="'+escapeHtml(a.title)+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="ph" style="display:none">📦</span>':'<span class="ph">'+(EMOJI[a.cat]||'📦')+'</span>';
  }
  if(a.sold)h+='<div class="media-sold"><span>Rupture de stock</span></div>';
  h+='<button class="fav-btn'+(favHas(a.id)?' is-on':'')+'" data-id="'+a.id+'" title="Ajouter aux favoris" onclick="event.preventDefault();event.stopPropagation();favToggle(\''+a.id+'\')"><svg viewBox="0 0 24 24"><path d="M12 20.25c-.23 0-.46-.07-.66-.22C7.1 17.1 3 13.5 3 9.5 3 6.9 5.1 4.8 7.7 4.8c1.5 0 2.9.72 3.8 1.9.9-1.18 2.3-1.9 3.8-1.9C17.9 4.8 20 6.9 20 9.5c0 4-4.1 7.6-8.34 10.53-.2.15-.43.22-.66.22z"/></svg></button>';
  if(a.draft)h+='<span class="badge badge-draft">Brouillon</span>';
  h+='</div>';
  h+='<div class="card-body"><h3 class="card-title">'+escapeHtml(a.title)+'</h3>';
  h+='<div class="card-foot"><div>'+(mp!==null?'<span class="price-label">À partir de</span><span class="price">'+mp+' €</span>':'<span class="price" style="font-size:1rem;color:var(--faint)">Indisponible</span>')+'</div>';
  h+='<div class="tags"><span class="tag">'+a.cat+'</span>'+(brand?'<span class="tag tag-brand '+bClass(brand)+'">'+brand+'</span>':'')+(a._fromDb?'<span class="tag tag-db" title="Importé depuis la base des appareils">Base appareils</span>':'')+'</div></div></div>';
  h+='</a>';
  return h;
}

function renderSubBrands(){
  var box=document.getElementById('subbrands'),brands=SALE_BRANDS[filter];
  if(!brands){box.innerHTML='';box.style.display='none';return;}
  box.style.display='flex';
  var h='<button class="subpill'+(brandFilter==='all'?' is-on':'')+'" onclick="setBrand(\'all\')">Toutes les marques</button>';
  brands.forEach(function(b){h+='<button class="subpill'+(brandFilter===b?' is-on':'')+'" onclick="setBrand(\''+b+'\')">'+b+'</button>';});
  box.innerHTML=h;
}

function setFilter(f,el){filter=f;brandFilter='all';renderCatbar();render();}
function setBrand(b){brandFilter=b;render();}
function setSort(v){sortMode=v;render();}
function togglePhoto(el){photoOnly=!photoOnly;el.classList.toggle('is-on',photoOnly);render();}
function toggleHideSold(el){hideSold=!hideSold;el.classList.toggle('is-on',hideSold);render();}
function toggleSold(id){for(var i=0;i<arts.length;i++)if(arts[i].id===id){arts[i].sold=!arts[i].sold;break;}saveArts();render();renderSections();}
function toggleDraft(id){for(var i=0;i<arts.length;i++)if(arts[i].id===id){arts[i].draft=!arts[i].draft;break;}saveArts();render();renderSections();}
function delArt(id){if(!confirm('Supprimer cet article de l\'aperçu ?'))return;arts=arts.filter(function(a){return a.id!==id;});saveArts();render();renderSections();if(document.getElementById('manageOverlay'))renderManageList();}

/* ════════════ GESTION DE TOUS LES ARTICLES (en stock ou non) ════════════ */
function openManage(){renderManageList();openOverlay('manageOverlay');}
function renderManageList(){
  var box=document.getElementById('manageList');if(!box)return;
  var q=(document.getElementById('manageSearch').value||'').toLowerCase();
  var stockF=document.getElementById('manageStockFilter').value;
  var list=arts.filter(function(a){
    if(stockF==='stock'&&a.sold)return false;
    if(stockF==='sold'&&!a.sold)return false;
    if(q&&(a.title||'').toLowerCase().indexOf(q)<0&&(a.cat||'').toLowerCase().indexOf(q)<0&&(getBrand(a)||'').toLowerCase().indexOf(q)<0)return false;
    return true;
  }).sort(function(a,b){return (a.title||'').localeCompare(b.title||'');});
  if(!list.length){box.innerHTML='<div class="manage-empty">Aucun article pour ce filtre.</div>';return;}
  box.innerHTML=list.map(function(a){
    var img=firstImg(a);
    var mp=minPrice(a);
    var meta=[a.cat,getBrand(a)].filter(Boolean).join(' · ');
    return '<div class="manage-row'+(a.sold?' is-sold':'')+(a.draft?' is-draft':'')+'">'+
      (img?'<img src="'+escapeHtml(img)+'" alt="">':'<div class="manage-row-noimg" style="width:48px;height:48px;background:var(--mist);border-radius:8px;flex:0 0 auto"></div>')+
      '<div class="mr-info"><div class="mr-title">'+escapeHtml(a.title||'(sans titre)')+(a.draft?' <span style="color:var(--mid);font-weight:500">(brouillon)</span>':'')+'</div><div class="mr-meta">'+escapeHtml(meta)+'</div></div>'+
      '<div class="mr-price">'+(mp!==null?mp+' €':'Indisponible')+'</div>'+
      '<div class="mr-actions">'+
        '<button class="iconbtn" title="'+(a.sold?'Remettre en stock':'Marquer rupture')+'" onclick="toggleSold(\''+a.id+'\');renderManageList()">'+(a.sold?'📦':'🚫')+'</button>'+
        '<button class="iconbtn" title="'+(a.draft?'Publier':'Mettre en brouillon')+'" onclick="toggleDraft(\''+a.id+'\');renderManageList()">'+(a.draft?'👁️':'🙈')+'</button>'+
        '<button class="iconbtn" title="Modifier" onclick="closeOverlay(\'manageOverlay\');openEdit(\''+a.id+'\')">✏️</button>'+
        '<button class="iconbtn" title="Supprimer" onclick="delArt(\''+a.id+'\')">🗑️</button>'+
      '</div></div>';
  }).join('');
}

function onSearch(v){
  var wasEmpty=!q;
  q=(v||'').toLowerCase();
  if(q){
    filter='all';brandFilter='all';
    var cats=document.querySelectorAll('.cat');
    for(var i=0;i<cats.length;i++)cats[i].classList.toggle('is-active',cats[i].dataset.f==='all');
    /* La grille filtrée est dans #boutique-complete, plus bas que le hero et les rayons :
       sans ça, la recherche semble ne rien faire tant qu'on n'a pas défilé jusque-là. */
    if(wasEmpty){
      var target=document.getElementById('boutique-complete');
      if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }
  render();
}

/* ════════════ FORMULAIRE ════════════ */
function openAdd(){editId=null;fillForm(null);document.getElementById('formTitle').textContent='Nouvel article';hideCode();openOverlay('formOverlay');}
function openEdit(id){var a=null;for(var i=0;i<arts.length;i++)if(arts[i].id===id){a=arts[i];break;}if(!a)return;editId=id;fillForm(a);document.getElementById('formTitle').textContent='Modifier l\'article';hideCode();openOverlay('formOverlay');}

function fillForm(a){
  document.getElementById('f_id').value=a?a.id:'';
  document.getElementById('f_title').value=a?a.title:'';
  document.getElementById('f_desc').value=a?(a.desc||''):'';
  document.getElementById('f_cat').value=a?a.cat:'';
  refreshBrandOptions(a?a.brand:'');
  curCompat=(a&&a.compat)?a.compat.map(normCompatItem):[];
  refreshCompat();
  curStorage=(a&&a.storage)?a.storage.map(function(x){return {size:x.size,sup:x.sup||0};}):[];
  refreshStorage();
  curConn=(a&&a.conn)?(Array.isArray(a.conn)?a.conn.slice():[a.conn]):[];
  renderConn();
  // Charge les versions (compat : ancien format colors → 1 version)
  if(a&&a.versions&&a.versions.length){
    curVersions=a.versions.map(function(v){
      var cols=normColors(v.colors);
      return {title:v.title||'',desc:v.desc||'',link:v.link||'',colors:cols};
    });
  }else{
    var cols=normColors(a?a.colors:[]);
    if(a&&a.prix&&Object.keys(a.prix).length){cols.forEach(function(c){if(!c.prix||!Object.keys(c.prix).length)c.prix=Object.assign({},a.prix);});}
    curVersions=[{title:'',desc:'',link:'',colors:cols}];
  }
  curVerIndex=0;
  curColors=curVersions[0].colors;
  document.getElementById('f_verCount').value=String(curVersions.length);
  document.getElementById('f_vedette').checked=!!(a&&a.vedette);
  document.getElementById('f_boite').checked=!!(a&&a.boiteOption);
  // option câble
  curCable=(a&&a.cable)?{fixed:a.cable.fixed||'',embouts:(a.cable.embouts||[]).slice(),lengths:(a.cable.lengths||[]).map(function(L){return {len:L.len,price:L.price||0};})}:{fixed:'',embouts:[],lengths:[]};
  document.getElementById('f_cable').checked=!!(a&&a.cable);
  toggleCableEditor();
  document.getElementById('f_sold').checked=!!(a&&a.sold);
  document.getElementById('f_draft').checked=!!(a&&a.draft);
  renderVersionTabs();
  renderColorEditor();
}

/* Change le nombre de versions (menu déroulant) */
function setVersionCount(n){
  n=parseInt(n,10)||1;
  // ajoute des versions vides si besoin
  while(curVersions.length<n)curVersions.push({title:'',desc:'',link:'',colors:[]});
  // retire les versions en trop (les dernières)
  if(curVersions.length>n)curVersions=curVersions.slice(0,n);
  if(curVerIndex>=curVersions.length)curVerIndex=curVersions.length-1;
  curColors=curVersions[curVerIndex].colors;
  renderVersionTabs();
  renderColorEditor();
}
/* Bascule sur une version */
function switchVersion(i){
  // sauvegarde la desc courante avant de changer
  saveCurrentVersionDesc();
  curVerIndex=i;curColors=curVersions[i].colors;
  renderVersionTabs();renderColorEditor();
}
function saveCurrentVersionDesc(){
  var d=document.getElementById('f_verDesc'),t=document.getElementById('f_verTitle'),l=document.getElementById('f_verLink');
  if(curVersions[curVerIndex]){
    if(d)curVersions[curVerIndex].desc=d.value;
    if(t)curVersions[curVerIndex].title=t.value;
    if(l)curVersions[curVerIndex].link=l.value;
  }
}
/* Affiche les onglets V1/V2/V3 + le champ mini-description de la version active */
function renderVersionTabs(){
  var wrap=document.getElementById('versionTabs');
  if(curVersions.length<=1){wrap.innerHTML='';wrap.style.display='none';return;}
  wrap.style.display='';
  var h='<div class="ver-btns">';
  for(var i=0;i<curVersions.length;i++){
    var t=curVersions[i].title?(': '+curVersions[i].title):'';
    h+='<button type="button" class="ver-btn'+(i===curVerIndex?' is-on':'')+'" onclick="switchVersion('+i+')">V'+(i+1)+'</button>';
  }
  h+='</div>';
  var v=curVersions[curVerIndex];
  h+='<div class="field" style="margin-top:.6rem"><label>Titre de la version V'+(curVerIndex+1)+'</label><input type="text" id="f_verTitle" placeholder="ex. Édition Standard" value="'+escapeAttr(v.title||'')+'"></div>';
  h+='<div class="field"><label>Mini-description de la version V'+(curVerIndex+1)+'</label><input type="text" id="f_verDesc" placeholder="ex. différences entre les appareils" value="'+escapeAttr(v.desc||'')+'"></div>';
  h+='<div class="field"><label>Lien vers une autre annonce <span style="font-weight:400;color:var(--faint)">(si cette version est un appareil à part)</span></label><input type="text" id="f_verLink" placeholder="ex. manette_ps5_edge" value="'+escapeAttr(v.link||'')+'"></div>';
  wrap.innerHTML=h;
  var dt=document.getElementById('f_verTitle');if(dt)dt.addEventListener('input',function(){curVersions[curVerIndex].title=dt.value;});
  var d=document.getElementById('f_verDesc');if(d)d.addEventListener('input',function(){curVersions[curVerIndex].desc=d.value;});
  var dl=document.getElementById('f_verLink');if(dl)dl.addEventListener('input',function(){curVersions[curVerIndex].link=dl.value;});
}
function escapeAttr(s){return (s||'').replace(/"/g,'&quot;').replace(/</g,'&lt;');}

/* Marque dépend du type d'appareil */
function refreshBrandOptions(selected){
  var cat=document.getElementById('f_cat').value;
  var brands=(typeof BRANDS_BY_CAT!=='undefined'&&BRANDS_BY_CAT[cat])?BRANDS_BY_CAT[cat]:[];
  var wrap=document.getElementById('brandField'),sel=document.getElementById('f_brand');
  if(!brands.length){wrap.style.display='none';sel.innerHTML='<option value="">—</option>';return;}
  wrap.style.display='';
  var h='<option value="">— Choisir une marque —</option>';
  brands.forEach(function(b){h+='<option value="'+b+'"'+(b===selected?' selected':'')+'>'+b+'</option>';});
  sel.innerHTML=h;
}

/* ─── Connectique de l'appareil (1 principal + jack en option) ─── */
var curConn=[];
function renderConn(){
  var box=document.getElementById('f_conn');if(!box)return;box.innerHTML='';
  var mains=['Non vérifié','USB-C','USB micro-B','USB-A','Lightning','Propriétaire'];
  var hasJack=curConn.indexOf('Jack 3.5mm')>=0;
  var mainSel=curConn.filter(function(x){return x!=='Jack 3.5mm';})[0]||'';
  var wrap=document.createElement('div');wrap.style.cssText='display:flex;flex-wrap:wrap;gap:.6rem;align-items:center';
  // connecteur principal : menu déroulant (choix unique)
  var sel=document.createElement('select');sel.style.cssText='font-size:.85rem;padding:.45rem .7rem;border:1px solid var(--line);border-radius:8px;background:#fff';
  var sh='<option value="">— Connecteur principal —</option>';
  mains.forEach(function(m){sh+='<option value="'+m+'"'+(mainSel===m?' selected':'')+'>'+m+'</option>';});
  sel.innerHTML=sh;
  sel.onchange=function(){
    var jack=curConn.indexOf('Jack 3.5mm')>=0;
    curConn=[];
    if(sel.value)curConn.push(sel.value);
    if(jack)curConn.push('Jack 3.5mm');
  };
  wrap.appendChild(sel);
  // jack : case à part
  var jlab=document.createElement('label');jlab.style.cssText='display:inline-flex;align-items:center;gap:.4rem;font-size:.85rem;font-weight:600;color:var(--mid);cursor:pointer';
  var jchk=document.createElement('input');jchk.type='checkbox';jchk.checked=hasJack;jchk.style.cssText='accent-color:var(--leaf);width:17px;height:17px';
  jchk.onchange=function(){
    var k=curConn.indexOf('Jack 3.5mm');
    if(jchk.checked){if(k<0)curConn.push('Jack 3.5mm');}
    else if(k>=0)curConn.splice(k,1);
  };
  jlab.appendChild(jchk);jlab.appendChild(document.createTextNode('+ Prise Jack 3.5mm'));
  wrap.appendChild(jlab);
  box.appendChild(wrap);
}

/* ─── Option câble ─── */
var curCable={fixed:'',embouts:[],lengths:[]};
function toggleCableEditor(){
  var on=document.getElementById('f_cable').checked;
  document.getElementById('cableField').style.display=on?'':'none';
  if(on)renderCableEditor();
}
function renderCableEditor(){
  var tips=(typeof CABLE_TIPS!=='undefined'?CABLE_TIPS:[]);
  // embouts dispo (chips multi)
  var ebox=document.getElementById('cb_embouts');ebox.innerHTML='';
  var ewrap=document.createElement('div');ewrap.style.cssText='display:flex;flex-wrap:wrap;gap:.35rem';
  tips.forEach(function(t){
    var on=curCable.embouts.indexOf(t)>=0;
    var chip=document.createElement('button');chip.type='button';chip.className='color-chip'+(on?' active':'');chip.textContent=t;
    chip.onclick=function(){var k=curCable.embouts.indexOf(t);if(k<0)curCable.embouts.push(t);else curCable.embouts.splice(k,1);renderCableEditor();};
    ewrap.appendChild(chip);
  });
  ebox.appendChild(ewrap);
  // longueurs + prix
  var lbox=document.getElementById('cb_lengths');lbox.innerHTML='';
  curCable.lengths.forEach(function(L,idx){
    var row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:.5rem;background:#fff;border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin-bottom:.35rem';
    var name=document.createElement('strong');name.textContent=L.len;name.style.cssText='font-size:.85rem;flex:1';
    var lab=document.createElement('span');lab.textContent='prix';lab.style.cssText='font-size:.78rem;color:var(--mid)';
    var inp=document.createElement('input');inp.type='number';inp.min='0';inp.value=L.price||'';inp.placeholder='0';inp.style.cssText='width:70px;padding:.3rem .4rem;border:1px solid var(--line);border-radius:6px';
    inp.oninput=function(){var v=parseFloat(inp.value);L.price=(isNaN(v)||v<0)?0:v;};
    var eur=document.createElement('span');eur.textContent='€';eur.style.fontSize='.8rem';
    var rm=document.createElement('button');rm.type='button';rm.textContent='✕';rm.style.cssText='border:none;background:none;cursor:pointer;color:#e03e3e';
    rm.onclick=function(){curCable.lengths.splice(idx,1);renderCableEditor();};
    row.appendChild(name);row.appendChild(lab);row.appendChild(inp);row.appendChild(eur);row.appendChild(rm);lbox.appendChild(row);
  });
  // menu d'ajout de longueur
  var pick=document.getElementById('cb_lenPick');
  var taken=curCable.lengths.map(function(x){return x.len;});
  var ph='<option value="">+ Ajouter une longueur…</option>';
  (typeof CABLE_LENGTHS!=='undefined'?CABLE_LENGTHS:[]).forEach(function(l){if(taken.indexOf(l)<0)ph+='<option value="'+l+'">'+l+'</option>';});
  pick.innerHTML=ph;
}
function addCableLength(len){
  if(!len)return;
  if(curCable.lengths.some(function(x){return x.len===len;}))return;
  curCable.lengths.push({len:len,price:0});
  renderCableEditor();
}

/* ─── Stockage (smartphones) ─── */
var curStorage=[]; // [{size, sup}]
function refreshStorage(){
  var cat=document.getElementById('f_cat').value;
  var field=document.getElementById('storageField');
  if(cat!=='Smartphone'){field.style.display='none';return;}
  field.style.display='';
  var pick=document.getElementById('storagePick');
  var taken=curStorage.map(function(x){return x.size;});
  var h='<option value="">+ Ajouter un stockage…</option>';
  (typeof STORAGES!=='undefined'?STORAGES:[]).forEach(function(s){if(taken.indexOf(s)<0)h+='<option value="'+s+'">'+s+'</option>';});
  pick.innerHTML=h;
  renderStorage();
}
function addStorage(size){
  if(!size)return;
  if(curStorage.some(function(x){return x.size===size;}))return;
  curStorage.push({size:size,sup:0});
  refreshStorage();
}
function renderStorage(){
  var box=document.getElementById('storageList');box.innerHTML='';
  if(!curStorage.length){var i=document.createElement('div');i.style.cssText='font-size:.8rem;color:var(--faint);margin-bottom:.4rem';i.textContent='Aucun stockage. (Optionnel)';box.appendChild(i);return;}
  curStorage.forEach(function(s,idx){
    var row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:.5rem;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;margin-bottom:.35rem';
    var name=document.createElement('strong');name.textContent=s.size;name.style.cssText='font-size:.85rem;flex:1';
    var lab=document.createElement('span');lab.textContent='supplément +';lab.style.cssText='font-size:.78rem;color:var(--mid)';
    var inp=document.createElement('input');inp.type='number';inp.min='0';inp.value=s.sup||'';inp.placeholder='0';inp.style.cssText='width:70px;padding:.3rem .4rem;border:1px solid var(--line);border-radius:6px';
    inp.oninput=function(){var v=parseFloat(inp.value);s.sup=(isNaN(v)||v<0)?0:v;};
    var eur=document.createElement('span');eur.textContent='€';eur.style.fontSize='.8rem';
    var rm=document.createElement('button');rm.type='button';rm.textContent='✕';rm.style.cssText='border:none;background:none;cursor:pointer;color:#e03e3e';
    rm.onclick=function(){curStorage.splice(idx,1);refreshStorage();};
    row.appendChild(name);row.appendChild(lab);row.appendChild(inp);row.appendChild(eur);row.appendChild(rm);box.appendChild(row);
  });
}

/* ─── Compatibilité (manettes) ─── */
var curCompat=[]; // [{device, modes:[...]}]
function normCompatItem(x){
  if(x.modes)return {device:x.device,modes:x.modes.slice()};
  return {device:x.device,modes:[x.adapter?'Avec adaptateur':'Par câble']};
}
function refreshCompat(){
  var cat=document.getElementById('f_cat').value;
  var field=document.getElementById('compatField');
  if(cat!=='Manette'){field.style.display='none';return;}
  field.style.display='';
  var pick=document.getElementById('compatPick');
  var taken=curCompat.map(function(x){return x.device;});
  var h='<option value="">+ Ajouter un appareil compatible…</option>';
  (typeof COMPAT_DEVICES!=='undefined'?COMPAT_DEVICES:[]).forEach(function(d){
    if(taken.indexOf(d)<0)h+='<option value="'+d+'">'+d+'</option>';
  });
  pick.innerHTML=h;
  renderCompat();
}
function addCompat(device){
  if(!device)return;
  if(curCompat.some(function(x){return x.device===device;}))return;
  curCompat.push({device:device,modes:['Par câble']});
  refreshCompat();
}
function renderCompat(){
  var box=document.getElementById('compatList');box.innerHTML='';
  if(!curCompat.length){var i=document.createElement('div');i.style.cssText='font-size:.8rem;color:var(--faint);margin-bottom:.4rem';i.textContent='Aucun appareil sélectionné.';box.appendChild(i);return;}
  var modes=(typeof COMPAT_MODES!=='undefined'?COMPAT_MODES:['Par câble','Avec adaptateur','Bluetooth','Adaptateur sans fil']);
  curCompat.forEach(function(c,idx){
    if(!c.modes)c.modes=[];
    var card=document.createElement('div');card.style.cssText='background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:.5rem .6rem;margin-bottom:.4rem';
    var head=document.createElement('div');head.style.cssText='display:flex;align-items:center;gap:.5rem;margin-bottom:.4rem';
    var name=document.createElement('strong');name.textContent=c.device;name.style.cssText='font-size:.85rem;flex:1';
    var rm=document.createElement('button');rm.type='button';rm.textContent='✕';rm.style.cssText='border:none;background:none;cursor:pointer;color:#e03e3e';
    rm.onclick=function(){curCompat.splice(idx,1);refreshCompat();};
    head.appendChild(name);head.appendChild(rm);card.appendChild(head);
    var mwrap=document.createElement('div');mwrap.style.cssText='display:flex;flex-wrap:wrap;gap:.35rem';
    modes.forEach(function(m){
      var on=c.modes.indexOf(m)>=0;
      var chip=document.createElement('button');chip.type='button';chip.className='color-chip'+(on?' active':'');chip.textContent=m;
      chip.onclick=function(){var k=c.modes.indexOf(m);if(k<0)c.modes.push(m);else c.modes.splice(k,1);renderCompat();};
      mwrap.appendChild(chip);
    });
    card.appendChild(mwrap);
    box.appendChild(card);
  });
}

var GRADE_LABELS=[['neuf','Neuf'],['mod','Modifié'],['recA','Grade A'],['recB','Grade B'],['recC','Grade C'],['occ','Occasion']];
function renderColorEditor(){
  var box=document.getElementById('f_colors');box.innerHTML='';
  var lbl=document.getElementById('verActiveLbl');if(lbl)lbl.textContent=curVersions.length>1?('— Version V'+(curVerIndex+1)):'';

  // Ajout d'une couleur (nom + hexa)
  var add=document.createElement('div');add.style.cssText='display:flex;gap:.4rem;margin-bottom:.3rem';
  add.innerHTML='<input type="text" id="cc_name" placeholder="Nom de la couleur (ex. Blanc)" style="flex:1"><input type="color" id="cc_hex" value="#888888" style="width:46px;padding:3px"><button type="button" class="color-chip" style="background:var(--leaf);color:#fff;border-color:var(--leaf)" id="cc_add">+ Ajouter</button>';
  box.appendChild(add);
  document.getElementById('cc_add').onclick=function(){
    var nm=document.getElementById('cc_name').value.trim(),hx=document.getElementById('cc_hex').value;
    if(!nm){alert('Indiquez un nom de couleur');return;}
    if(curColors.some(function(x){return x.name.toLowerCase()===nm.toLowerCase();})){alert('Couleur déjà ajoutée');return;}
    curColors.push({name:nm,hex:hx,imgs:[],prix:{}});renderColorEditor();
  };

  if(!curColors.length){var info=document.createElement('div');info.style.cssText='font-size:.8rem;color:var(--faint);padding:.5rem 0';info.textContent='Ajoute au moins une couleur. La 1re couleur et sa 1re photo servent d\'image principale.';box.appendChild(info);return;}

  curColors.forEach(function(c,idx){
    if(!c.imgs)c.imgs=[];if(!c.prix)c.prix={};
    var card=document.createElement('div');card.style.cssText='border:1px solid var(--line);border-radius:10px;padding:.7rem;margin-top:.5rem;background:var(--paper)';
    // en-tête couleur
    var head=document.createElement('div');head.style.cssText='display:flex;align-items:center;gap:.5rem;margin-bottom:.6rem';
    head.innerHTML='<span style="width:20px;height:20px;border-radius:4px;border:1px solid #000;background:'+c.hex+'"></span><strong style="font-size:.88rem">'+c.name+'</strong>'+(idx===0?'<span style="font-size:.62rem;font-weight:700;color:var(--leaf-deep);background:var(--mist);padding:.1rem .4rem;border-radius:50px">par défaut</span>':'');
    var up=document.createElement('button');up.type='button';up.textContent='↑';up.style.cssText='margin-left:auto;width:26px;height:26px;border:1px solid var(--line);background:#fff;border-radius:6px;cursor:pointer;'+(idx===0?'opacity:.3':'');
    up.onclick=function(){if(idx>0){var t=curColors[idx-1];curColors[idx-1]=curColors[idx];curColors[idx]=t;renderColorEditor();}};
    var dn=document.createElement('button');dn.type='button';dn.textContent='↓';dn.style.cssText='width:26px;height:26px;border:1px solid var(--line);background:#fff;border-radius:6px;cursor:pointer;margin-left:.3rem;'+(idx===curColors.length-1?'opacity:.3':'');
    dn.onclick=function(){if(idx<curColors.length-1){var t=curColors[idx+1];curColors[idx+1]=curColors[idx];curColors[idx]=t;renderColorEditor();}};
    var del=document.createElement('button');del.type='button';del.textContent='✕';del.style.cssText='margin-left:.3rem;border:none;background:none;cursor:pointer;color:#e03e3e';
    del.onclick=function(){curColors.splice(idx,1);renderColorEditor();};
    head.appendChild(up);head.appendChild(dn);head.appendChild(del);card.appendChild(head);

    // PRIX par grade (entre la couleur et les photos) — grades selon le type
    var curCat=document.getElementById('f_cat').value;
    var grades=(typeof gradesFor==='function')?gradesFor(curCat):GRADE_LABELS.map(function(g){return [g[0],g[1]];});
    var plabel=document.createElement('div');plabel.style.cssText='font-size:.72rem;font-weight:700;color:var(--mid);margin-bottom:.3rem';plabel.textContent='Prix par état (€) — laisser vide = Indisponible';card.appendChild(plabel);
    var pgrid=document.createElement('div');pgrid.className='price-grid';pgrid.style.marginBottom='.6rem';
    grades.forEach(function(g){
      var cell=document.createElement('div');
      var lab=document.createElement('label');lab.textContent=g[1];lab.style.fontSize='.7rem';
      var inp=document.createElement('input');inp.type='number';inp.min='0';inp.value=(c.prix&&c.prix[g[0]])||'';
      inp.oninput=function(){var v=parseFloat(inp.value);if(isNaN(v)||v<=0)delete c.prix[g[0]];else c.prix[g[0]]=v;};
      cell.appendChild(lab);cell.appendChild(inp);pgrid.appendChild(cell);
    });
    card.appendChild(pgrid);

    // PHOTOS (standard)
    var ilabel=document.createElement('div');ilabel.style.cssText='font-size:.72rem;font-weight:700;color:var(--mid);margin-bottom:.3rem';ilabel.textContent='Photos';card.appendChild(ilabel);
    c.imgs.forEach(function(url,ui){
      var row=document.createElement('div');row.style.cssText='display:flex;gap:.4rem;align-items:center;margin-bottom:.35rem';
      var inp=document.createElement('input');inp.type='text';inp.value=url;inp.placeholder='https://… (photo '+(ui+1)+')';inp.style.flex='1';
      inp.oninput=function(){c.imgs[ui]=inp.value.trim();};
      var rm=document.createElement('button');rm.type='button';rm.textContent='🗑';rm.style.cssText='border:none;background:none;cursor:pointer';
      rm.onclick=function(){c.imgs.splice(ui,1);renderColorEditor();};
      row.appendChild(inp);row.appendChild(rm);card.appendChild(row);
    });
    var addImg=document.createElement('button');addImg.type='button';addImg.textContent='+ Ajouter une photo';addImg.style.cssText='font-size:.78rem;font-weight:600;color:var(--leaf-deep);background:var(--mist);border:1px dashed var(--line);border-radius:8px;padding:.35rem .7rem;cursor:pointer';
    addImg.onclick=function(){c.imgs.push('');renderColorEditor();};
    card.appendChild(addImg);

    // PHOTOS spécifiques au grade Modifié (Manette + Console uniquement)
    var showMod=(curCat==='Manette'||curCat==='Console');
    if(showMod){
    if(!c.imgsMod)c.imgsMod=[];
    var mlabel=document.createElement('div');mlabel.style.cssText='font-size:.72rem;font-weight:700;color:var(--mid);margin:.6rem 0 .3rem';mlabel.textContent='Photos du grade « Modifié » (optionnel)';card.appendChild(mlabel);
    c.imgsMod.forEach(function(url,ui){
      var row=document.createElement('div');row.style.cssText='display:flex;gap:.4rem;align-items:center;margin-bottom:.35rem';
      var inp=document.createElement('input');inp.type='text';inp.value=url;inp.placeholder='https://… (modifié '+(ui+1)+')';inp.style.flex='1';
      inp.oninput=function(){c.imgsMod[ui]=inp.value.trim();};
      var rm=document.createElement('button');rm.type='button';rm.textContent='🗑';rm.style.cssText='border:none;background:none;cursor:pointer';
      rm.onclick=function(){c.imgsMod.splice(ui,1);renderColorEditor();};
      row.appendChild(inp);row.appendChild(rm);card.appendChild(row);
    });
    var addImgM=document.createElement('button');addImgM.type='button';addImgM.textContent='+ Photo modifié';addImgM.style.cssText='font-size:.78rem;font-weight:600;color:#8a4e00;background:#fde7cf;border:1px dashed #e0a060;border-radius:8px;padding:.35rem .7rem;cursor:pointer';
    addImgM.onclick=function(){c.imgsMod.push('');renderColorEditor();};
    card.appendChild(addImgM);
    }
    box.appendChild(card);
  });
}

function cleanColorList(list){
  return (list||[]).map(function(c){
    var prix={};PRICE_KEYS.forEach(function(k){var v=c.prix&&c.prix[k];if(v&&v>0)prix[k]=v;});
    return {name:c.name,hex:c.hex,imgs:(c.imgs||[]).filter(function(u){return u&&u.trim();}),imgsMod:(c.imgsMod||[]).filter(function(u){return u&&u.trim();}),prix:prix};
  });
}
function collectForm(){
  var title=document.getElementById('f_title').value.trim();
  if(!title){alert('Le titre est obligatoire');return null;}
  var cat=document.getElementById('f_cat').value;
  if(!cat){alert('Choisis un type d\'appareil');return null;}
  var id=document.getElementById('f_id').value.trim();
  if(!id)id=slugify(title);
  id=slugify(id);
  var isDraft=document.getElementById('f_draft').checked;
  saveCurrentVersionDesc();

  // nettoie chaque version
  var cleanVersions=curVersions.map(function(v){
    return {title:(v.title||'').trim(),desc:(v.desc||'').trim(),link:(v.link||'').trim(),colors:cleanColorList(v.colors)};
  });
  // au moins une couleur quelque part
  var anyColor=cleanVersions.some(function(v){return v.colors.length;});
  if(!anyColor){alert('Ajoute au moins une couleur (avec ses prix) sur une version.');return null;}
  // au moins un prix (sauf brouillon)
  var anyPrice=cleanVersions.some(function(v){return v.colors.some(function(c){return Object.keys(c.prix).length;});});
  if(!anyPrice&&!isDraft){alert('Indiquez au moins un prix, ou cochez « Annonce incomplète »');return null;}

  var base={id:id,title:title,cat:document.getElementById('f_cat').value,brand:document.getElementById('f_brand').value,desc:document.getElementById('f_desc').value.trim(),vedette:document.getElementById('f_vedette').checked,boiteOption:document.getElementById('f_boite').checked,sold:document.getElementById('f_sold').checked,draft:isDraft};
  if(curConn.length){base.conn=curConn.slice();}
  if(base.cat==='Manette'&&curCompat.length){base.compat=curCompat.filter(function(x){return x.modes&&x.modes.length;}).map(function(x){return {device:x.device,modes:x.modes.slice()};});}
  if(base.cat==='Smartphone'&&curStorage.length){base.storage=curStorage.map(function(x){return {size:x.size,sup:x.sup||0};});}
  if(document.getElementById('f_cable').checked){
    var lens=curCable.lengths.filter(function(L){return L.price&&L.price>0;});
    if(!curCable.embouts.length||!lens.length){alert('Option câble : choisis au moins un embout et une longueur avec un prix.');return null;}
    var fixedFromConn=(curConn.length&&curConn[0]!=='Non vérifié')?curConn[0]:'';
    base.cable={fixed:fixedFromConn,embouts:curCable.embouts.slice(),lengths:lens.map(function(L){return {len:L.len,price:L.price};})};
  }
  if(cleanVersions.length>1){base.versions=cleanVersions;}
  else{base.colors=cleanVersions[0].colors;} // 1 seule version → format simple
  return base;
}

function saveArticle(){
  var d=collectForm();if(!d)return;
  if(editId!==null){for(var i=0;i<arts.length;i++)if(arts[i].id===editId){var merged=Object.assign({},arts[i],d);if(d.versions){delete merged.colors;}else{delete merged.versions;}delete merged.prix;if(!d.compat)delete merged.compat;if(!d.storage)delete merged.storage;if(!d.cable)delete merged.cable;if(!d.conn)delete merged.conn;arts[i]=merged;break;}}
  else{if(arts.some(function(a){return a.id===d.id;})){alert('Cet identifiant existe déjà : '+d.id);return;}arts.push(d);}
  saveArts();render();closeOverlay('formOverlay');
}

/* ─── Génération du code mk(...) ─── */
function q1(s){return "'"+String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'";}
function genCode(){
  var d=collectForm();if(!d)return;
  var prixParts=[];PRICE_KEYS.forEach(function(k){if(d.prix[k])prixParts.push(k+':'+d.prix[k]);});
  var prixStr='{ '+prixParts.join(', ')+' }';
  var optParts=[];
  if(d.vedette)optParts.push('vedette:true');
  if(d.sold)optParts.push('sold:true');
  if(d.draft)optParts.push('draft:true');
  if(d.desc)optParts.push('desc:'+q1(d.desc));
  if(d.colors&&d.colors.length){
    var cols=d.colors.map(function(c){var imgs=(c.imgs||[]).map(q1).join(', ');return '{ name:'+q1(c.name)+', hex:'+q1(c.hex)+', imgs:['+imgs+'] }';}).join(',\n      ');
    optParts.push('colors:[\n      '+cols+'\n    ]');
  }
  var optStr=optParts.length?'{\n    '+optParts.join(',\n    ')+'\n  }':'{}';
  var code='  mk('+q1(d.id)+', '+q1(d.title)+', '+q1(d.cat)+', '+q1(d.brand)+',\n    '+prixStr+',\n    '+optStr+'\n  ),';
  var out=document.getElementById('codeOut');out.style.display='block';
  document.getElementById('codeText').value=code;
  out.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function hideCode(){var o=document.getElementById('codeOut');if(o)o.style.display='none';}
function copyCode(){var t=document.getElementById('codeText');t.select();t.setSelectionRange(0,99999);try{document.execCommand('copy');var b=document.getElementById('copyBtn');var old=b.textContent;b.textContent='✓ Copié';setTimeout(function(){b.textContent=old;},1500);}catch(e){alert('Copie impossible, sélectionnez le texte manuellement.');}}

/* ─── ENREGISTRER : génère et télécharge un data.js complet ─── */
function colorToCode(c){
  var imgs=(c.imgs||[]).filter(function(u){return u&&u.trim();}).map(q1).join(', ');
  var imgsMod=(c.imgsMod||[]).filter(function(u){return u&&u.trim();}).map(q1).join(', ');
  var pp=[];PRICE_KEYS.forEach(function(k){if(c.prix&&c.prix[k])pp.push(k+':'+c.prix[k]);});
  var prixStr=pp.length?', prix:{ '+pp.join(', ')+' }':'';
  var modStr=imgsMod?', imgsMod:['+imgsMod+']':'';
  return '{ name:'+q1(c.name)+', hex:'+q1(c.hex)+', imgs:['+imgs+']'+modStr+prixStr+' }';
}
function artToCode(a){
  var optParts=[];
  if(a.vedette)optParts.push('vedette:true');
  if(a.boiteOption)optParts.push('boiteOption:true');
  if(a.sold)optParts.push('sold:true');
  if(a.draft)optParts.push('draft:true');
  if(a.desc)optParts.push('desc:'+q1(a.desc));
  if(a.conn){var cn=(Array.isArray(a.conn)?a.conn:[a.conn]).map(q1).join(', ');optParts.push('conn:['+cn+']');}
  if(a.compat&&a.compat.length){
    var cc=a.compat.map(function(x){var n=normCompatItem(x);var modes=n.modes.map(q1).join(', ');return '{ device:'+q1(x.device)+', modes:['+modes+'] }';}).join(', ');
    optParts.push('compat:['+cc+']');
  }
  if(a.storage&&a.storage.length){
    var ss=a.storage.map(function(x){return '{ size:'+q1(x.size)+', sup:'+(x.sup||0)+' }';}).join(', ');
    optParts.push('storage:['+ss+']');
  }
  if(a.cable){
    var emb=(a.cable.embouts||[]).map(q1).join(', ');
    var lns=(a.cable.lengths||[]).map(function(L){return '{ len:'+q1(L.len)+', price:'+(L.price||0)+' }';}).join(', ');
    optParts.push('cable:{ fixed:'+q1(a.cable.fixed||'')+', embouts:['+emb+'], lengths:['+lns+'] }');
  }
  if(a.versions&&a.versions.length>1){
    var vers=a.versions.map(function(v){
      var cols=normColors(v.colors).map(colorToCode).join(',\n        ');
      var extra='';
      if(v.title)extra+=' title:'+q1(v.title)+',';
      extra+=' desc:'+q1(v.desc||'')+',';
      if(v.link)extra+=' link:'+q1(v.link)+',';
      return '{'+extra+' colors:[\n        '+cols+'\n      ] }';
    }).join(',\n    ');
    optParts.push('versions:[\n    '+vers+'\n  ]');
  }else{
    var srcCols=(a.versions&&a.versions.length)?a.versions[0].colors:a.colors;
    if(srcCols&&srcCols.length){
      var cols=normColors(srcCols).map(colorToCode).join(',\n      ');
      optParts.push('colors:[\n      '+cols+'\n    ]');
    }
  }
  var optStr=optParts.length?'{\n    '+optParts.join(',\n    ')+'\n  }':'{}';
  return '  mk('+q1(a.id)+', '+q1(a.title)+', '+q1(a.cat)+', '+q1(a.brand||'')+',\n    '+optStr+'\n  )';
}
function buildDataFile(){
  function arr(a){return '['+a.map(function(x){return q1(x);}).join(',')+']';}
  function etatLines(list){return list.map(function(e){return "  ['"+e[0]+"','"+e[1].replace(/'/g,"\\'")+"','"+e[2].replace(/'/g,"\\'")+"']";}).join(',\n');}
  function brandsObj(){var ks=Object.keys(BRANDS_BY_CAT);return ks.map(function(k){return "  "+(/[^A-Za-z]/.test(k)?("'"+k+"'"):k)+":"+arr(BRANDS_BY_CAT[k]);}).join(',\n');}
  var header=
"/* ════════════════════════════════════════════════════════════════\n"+
"   SECONDE VIE — DONNÉES DES ARTICLES\n"+
"   Fichier généré par le bouton « Enregistrer » du mode Admin.\n"+
"   Pour publier : remplace l'ancien assets/data.js par celui-ci.\n"+
"   ════════════════════════════════════════════════════════════════ */\n\n"+
"var EMOJI={Smartphone:'📱','PC / Mac':'💻',Console:'🎮',Manette:'🕹','Jeu vidéo':'🎯',Enceinte:'🔊',Accessoire:'🎧',Autre:'📦'};\n\n"+
"var HIDDEN_CATS="+arr(hiddenCats)+";\n\n"+
"var DATA_VERSION="+(typeof DATA_VERSION!=='undefined'?(DATA_VERSION+1):1)+";\n\n"+
"var ETATS_MOD=[\n"+etatLines(ETATS_MOD)+"\n];\n"+
"var ETATS_STD=[\n"+etatLines(ETATS_STD)+"\n];\n"+
"var ETATS=ETATS_STD;\nvar ETATS_M=ETATS_MOD;\n"+
"function gradesFor(cat){return (cat==='Manette'||cat==='Console')?ETATS_MOD:ETATS_STD;}\n\n"+
"var BRANDS_BY_CAT={\n"+brandsObj()+"\n};\n"+
"var STORAGES="+arr(STORAGES)+";\n"+
"var COMPAT_DEVICES="+arr(COMPAT_DEVICES)+";\n"+
"var COMPAT_MODES="+arr(COMPAT_MODES)+";\n"+
"var CONNECTIQUES="+arr(CONNECTIQUES)+";\n"+
"var CABLE_TIPS="+arr(CABLE_TIPS)+";\n"+
"var CABLE_LENGTHS="+arr(CABLE_LENGTHS)+";\n\n"+
"function mk(id,title,cat,brand,opts){\n"+
"  return Object.assign(\n"+
"    {id:id,title:title,cat:cat,brand:brand||'',desc:'',sold:false,vedette:false,boiteOption:false,draft:false,colors:[]},\n"+
"    opts||{}\n"+
"  );\n"+
"}\n\n"+
"var DEF=[\n\n";
  var body=arts.map(artToCode).join(',\n\n');
  return header+body+'\n\n];\n';
}
function saveDataFile(){
  if(!arts.length){alert('Aucun article à enregistrer.');return;}
  var content=buildDataFile();
  var blob=new Blob([content],{type:'text/javascript;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');a.href=url;a.download='data.js';document.body.appendChild(a);a.click();
  setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url);},100);
}

function openOverlay(id){document.getElementById(id).classList.add('open');}
function closeOverlay(id){document.getElementById(id).classList.remove('open');}
document.addEventListener('click',function(e){if(e.target.classList&&e.target.classList.contains('overlay'))e.target.classList.remove('open');});

/* aperçu live de l'identifiant (adresse) */
function updateIdPreview(){
  var idEl=document.getElementById('f_id'),tEl=document.getElementById('f_title'),pv=document.getElementById('idPreview');
  if(!pv)return;
  var val=(idEl.value.trim()||tEl.value.trim());
  pv.textContent=slugify(val)||'mon_article';
}
(function(){
  var idEl=document.getElementById('f_id'),tEl=document.getElementById('f_title');
  if(idEl)idEl.addEventListener('input',updateIdPreview);
  if(tEl)tEl.addEventListener('input',updateIdPreview);
})();

/* ─── Mode admin : réservé au compte réparateur connecté ───
   L'ancien mode « admin » public (bouton + ?edit=ID accessibles à
   n'importe quel visiteur) a été retiré. Le statut admin n'est plus
   jamais déclenché côté client : il est vérifié auprès de Supabase,
   avec le jeton de session du compte connecté, contre la table
   `repairers` (protégée par une policy RLS user_id = auth.uid()).
   Un client ne peut donc jamais l'obtenir, même en modifiant le
   localStorage ou l'URL dans son navigateur. */
try{localStorage.removeItem('sv_admin');}catch(e){} // migration : l'ancien flag public n'a plus cours

function readRepairerSession(){
  try{
    var raw=localStorage.getItem('sb-bagucelglclcssoclyaw-auth-token');
    if(!raw)return null;
    var s=JSON.parse(raw);
    if(!s||!s.access_token||!s.user||!s.user.id)return null;
    if(s.expires_at&&(Date.now()/1000)>s.expires_at)return null;
    return s;
  }catch(e){return null;}
}
function verifyRepairer(){
  var session=readRepairerSession();
  if(!session)return Promise.resolve(false);
  return fetch(SUPABASE_URL+'/rest/v1/repairers?select=user_id&user_id=eq.'+encodeURIComponent(session.user.id),
    {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}})
    .then(function(res){return res.ok?res.json():[];})
    .then(function(rows){return !!(rows&&rows.length);})
    .catch(function(){return false;});
}
function enableAdminUI(){
  admin=true;
  document.body.classList.add('admin');
  ['resetBtn','saveFileBtn'].forEach(function(id){var el=document.getElementById(id);if(el)el.style.display='';});
  renderCatbar();render();renderSections();renderSectionsAdmin();
}

renderCatbar();
render();
loadDbArts();
loadBoutiqueSections();

var STK_SESSION=null;
verifyRepairer().then(function(isRepairer){
  if(!isRepairer)return;
  STK_SESSION=readRepairerSession();
  enableAdminUI();
  var m=/[?&]edit=([^&]*)/.exec(location.search);
  if(m)openEdit(decodeURIComponent(m[1]));
});

/* ════════════════════════════════════════════════════════════════
   APPAREILS EN STOCK — panneau admin « en direct »
   ────────────────────────────────────────────────────────────────
   Écrit directement dans la table stock_appareils (+ appareils_base
   si besoin) via l'API Supabase, avec le jeton du compte réparateur
   connecté (la table est protégée par une policy RLS : seul un
   réparateur authentifié peut lire/écrire ses lignes). Dès qu'un
   appareil est coché « Publier », il apparaît dans la boutique sans
   rien à copier/coller ni redéployer — contrairement à l'ancien
   formulaire « Nouvel article » qui ne fait qu'un aperçu local.
   ════════════════════════════════════════════════════════════════ */
var STK_TYPES=['Téléphone','Tablette','Console','Manette','PC portable','MP4','Enceinte','Accessoire','Autre'];
var STK_ETATS=[['neuf','Neuf'],['occ','Occasion'],['recA','Reconditionné grade A'],['recB','Reconditionné grade B'],['recC','Reconditionné grade C'],['mod','Modifié']];
function stkEtatsFor(type){var avecMod=type==='Manette'||type==='Console';return STK_ETATS.filter(function(e){return avecMod||e[0]!=='mod';});}
function stkAuthHeaders(json){var h={apikey:SUPABASE_KEY,Authorization:'Bearer '+(STK_SESSION&&STK_SESSION.access_token||SUPABASE_KEY)};if(json){h['Content-Type']='application/json';h['Prefer']='return=representation';}return h;}
var STK_ITEMS=[],STK_EDIT=null,STK_ADD=false,STK_ERR='';

function openStockPanel(){openOverlay('stockOverlay');stkPanelLoad();}
function stkPanelLoad(){
  fetch(SUPABASE_URL+'/rest/v1/stock_appareils?select=*&order=nom',{headers:stkAuthHeaders(false)})
    .then(function(res){return res.ok?res.json():[];})
    .then(function(rows){STK_ITEMS=rows||[];stkPanelRender();})
    .catch(function(){STK_ITEMS=[];stkPanelRender();});
}
function stkShowErr(msg){STK_ERR=msg;var e=document.getElementById('stkPanelErr');if(e)e.textContent=msg;}
function stkPanelRender(){
  var f=document.getElementById('stkPanelForm'),l=document.getElementById('stkPanelList'),e=document.getElementById('stkPanelErr');
  if(!f)return;
  e.textContent=STK_ERR||'';
  f.innerHTML=stkFormHtml();
  l.innerHTML=stkListHtml();
}
function stkToggleAdd(){STK_ADD=!STK_ADD;STK_EDIT=null;STK_ERR='';stkPanelRender();}
function stkEdit(id){STK_EDIT=id;STK_ADD=false;STK_ERR='';stkPanelRender();}
function stkCancelEdit(){STK_EDIT=null;STK_ADD=false;STK_ERR='';stkPanelRender();}

function stkFormHtml(){
  if(!STK_ADD&&!STK_EDIT)return '<button class="btn-primary" onclick="stkToggleAdd()">+ Ajouter un appareil</button>';
  var x=STK_EDIT?STK_ITEMS.find(function(i){return i.id===STK_EDIT;}):null;
  var type=x?x.appareil:(STK_TYPES[0]);
  return '<div class="field"><label>Type d\'appareil</label><select id="stkType" onchange="stkPanelRender()">'+STK_TYPES.map(function(t){return '<option value="'+t+'"'+(type===t?' selected':'')+'>'+t+'</option>';}).join('')+'</select></div>'+
    '<div class="field"><label>Marque</label><input id="stkMarque" value="'+escapeHtml(x?x.categorie:'')+'" placeholder="Ex. Apple, Sony, Nintendo…"></div>'+
    '<div class="field"><label>Modèle</label><input id="stkModele" value="'+escapeHtml(x?x.modele:'')+'" placeholder="Ex. iPhone 13, PS5 - DualSense…"></div>'+
    '<div class="field"><label>Couleur (si pertinent)</label><input id="stkCouleur" value="'+escapeHtml(x&&x.couleur||'')+'" placeholder="Ex. Blanc"></div>'+
    '<div class="field"><label>Quantité disponible</label><input id="stkQte" inputmode="numeric" value="'+(x?x.qte:1)+'"></div>'+
    '<div class="field"><label>État affiché en boutique</label><select id="stkEtat">'+
      '<option value="">- Non défini -</option>'+stkEtatsFor(type).map(function(e){return '<option value="'+e[0]+'"'+(x&&x.etat_vente===e[0]?' selected':'')+'>'+e[1]+'</option>';}).join('')+
    '</select></div>'+
    '<div class="field"><label>Prix de vente (€)</label><input id="stkPrix" inputmode="decimal" value="'+(x&&x.prix_vente!=null?x.prix_vente:'')+'" placeholder="Ex. 249"></div>'+
    '<div class="field"><label>Photos (une adresse de photo par ligne)</label><textarea id="stkPhotos" placeholder="https://…">'+escapeHtml(x&&Array.isArray(x.photos)?x.photos.join('\n'):'')+'</textarea></div>'+
    '<div class="field"><label>Description (affichée sur la fiche)</label><textarea id="stkDesc" placeholder="État, accessoires inclus, particularités…">'+escapeHtml(x?x.description:'')+'</textarea></div>'+
    '<label class="check"><input type="checkbox" id="stkPublier"'+(x?(x.en_boutique?' checked':''):' checked')+'> Publier dans la boutique</label>'+
    '<div class="row2" style="margin-top:.5rem"><button class="btn-primary" onclick="stkSave()">'+(STK_EDIT?'Enregistrer':'Ajouter')+'</button><button class="btn-ghost" onclick="stkCancelEdit()">Annuler</button></div>'+
    (STK_EDIT?'<button class="btn-ghost" style="margin-top:.5rem;color:#b3261e" onclick="stkDelete(\''+STK_EDIT+'\')">Supprimer cet appareil</button>':'');
}
function stkListHtml(){
  if(!STK_ITEMS.length)return '<p class="hint">Aucun appareil enregistré pour le moment.</p>';
  var groups={},order=[];
  STK_ITEMS.forEach(function(x){var k=[x.appareil,x.categorie,x.modele].join('|');if(!groups[k]){groups[k]=[];order.push(k);}groups[k].push(x);});
  return order.map(function(k){
    var items=groups[k],first=items[0];
    var title=[first.appareil,first.categorie,first.modele].filter(Boolean).join(' · ');
    var lignes=items.map(function(x){
      var dispo=(x.qte||0)-(x.res||0);
      var etat=(STK_ETATS.find(function(e){return e[0]===x.etat_vente;})||[])[1]||'';
      var pub=x.en_boutique?'<span style="color:#2f6b3a">🛒 En boutique'+(x.prix_vente!=null?' · '+x.prix_vente+' €':'')+'</span>':'<span class="hint">Pas publié</span>';
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:.5rem 0;border-top:1px solid var(--line);cursor:pointer" onclick="stkEdit(\''+x.id+'\')">'+
        '<div><div style="font-weight:600">'+escapeHtml(x.couleur||'Sans couleur')+(etat?' · '+etat:'')+'</div><div class="hint">'+(dispo>0?dispo+' en stock':'Rupture')+(x.res>0?' · '+x.res+' réservé'+(x.res>1?'s':''):'')+'</div>'+pub+'</div>'+
        '</div>';
    }).join('');
    return '<div class="card" style="cursor:default;padding:.9rem 1rem;margin-bottom:.6rem"><div style="font-weight:700">'+escapeHtml(title)+'</div>'+lignes+'</div>';
  }).join('');
}
function stkFindOrCreateBase(type,marque,modele){
  return fetch(SUPABASE_URL+'/rest/v1/appareils_base?select=id&type=eq.'+encodeURIComponent(type)+'&modele=eq.'+encodeURIComponent(modele),
    {headers:stkAuthHeaders(false)})
    .then(function(res){return res.ok?res.json():[];})
    .then(function(rows){
      if(rows&&rows[0])return rows[0].id;
      return fetch(SUPABASE_URL+'/rest/v1/appareils_base',{method:'POST',headers:stkAuthHeaders(true),body:JSON.stringify({type:type,marque:marque,modele:modele})})
        .then(function(res){return res.ok?res.json():null;})
        .then(function(rows){return rows&&rows[0]?rows[0].id:null;});
    });
}
function stkSave(){
  STK_ERR='';
  var type=document.getElementById('stkType').value;
  var marque=document.getElementById('stkMarque').value.trim();
  var modele=document.getElementById('stkModele').value.trim();
  var couleur=document.getElementById('stkCouleur').value.trim();
  var qte=parseInt(document.getElementById('stkQte').value,10);
  var etat=document.getElementById('stkEtat').value||null;
  var prixRaw=document.getElementById('stkPrix').value.trim().replace(',','.');
  var prix=prixRaw?parseFloat(prixRaw):null;
  var photos=document.getElementById('stkPhotos').value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
  var desc=document.getElementById('stkDesc').value.trim()||null;
  var publier=document.getElementById('stkPublier').checked;
  if(!modele){stkShowErr('Indique au moins le modèle.');return;}
  if(isNaN(qte)||qte<0){stkShowErr('Quantité invalide.');return;}
  if(prixRaw&&(isNaN(prix)||prix<0)){stkShowErr('Prix de vente invalide.');return;}
  if(publier&&(prix==null||!etat)){stkShowErr('Pour publier : renseigne un prix de vente et un état.');return;}
  stkFindOrCreateBase(type,marque,modele).then(function(baseId){
    var nom=[type,marque,modele,couleur].filter(Boolean).join(' · ');
    var payload={nom:nom,appareil:type,categorie:marque,modele:modele,couleur:couleur||null,appareil_base_id:baseId,qte:qte,etat_vente:etat,prix_vente:prix,photos:photos.length?photos:null,description:desc,en_boutique:publier};
    var req=STK_EDIT?fetch(SUPABASE_URL+'/rest/v1/stock_appareils?id=eq.'+encodeURIComponent(STK_EDIT),{method:'PATCH',headers:stkAuthHeaders(true),body:JSON.stringify(payload)})
      :fetch(SUPABASE_URL+'/rest/v1/stock_appareils',{method:'POST',headers:stkAuthHeaders(true),body:JSON.stringify(payload)});
    req.then(function(res){
      if(!res.ok){stkShowErr('Erreur : impossible d\'enregistrer.');return;}
      STK_EDIT=null;STK_ADD=false;STK_ERR='';
      stkPanelLoad();
      loadDbArts();
    }).catch(function(){STK_ERR='Erreur réseau : impossible d\'enregistrer.';stkPanelRender();});
  });
}
function stkDelete(id){
  var x=STK_ITEMS.find(function(i){return i.id===id;});
  if(!x)return;
  if(x.res>0){STK_ERR='Impossible : cet appareil est réservé pour une vente en cours.';stkPanelRender();return;}
  if(!confirm('Supprimer « '+x.nom+' » du stock ?'))return;
  fetch(SUPABASE_URL+'/rest/v1/stock_appareils?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:stkAuthHeaders(false)})
    .then(function(res){
      if(!res.ok){STK_ERR='Erreur : suppression impossible.';stkPanelRender();return;}
      STK_EDIT=null;
      stkPanelLoad();
      loadDbArts();
    });
}

/* ─── Carrousel "coverflow" du hero boutique ───
   Reprend exactement le prototype validé : 3 produits avec leur photo
   détourée + une petite description, défilement permanent très doux,
   glisser pour accélérer/ralentir avec une décélération naturelle
   (jamais d'arrêt sec), et un fondu du panneau de texte à droite quand
   la carte active change. Clic sur une carte -> la recentre. */
(function(){
  var stage=document.getElementById('hfStage'),track=document.getElementById('hfTrack'),dotsBox=document.getElementById('hfDots');
  var panelName=document.getElementById('hfPanelName'),panelDesc=document.getElementById('hfPanelDesc');
  var stageWrap=document.getElementById('hfStageWrap'),zoomImg=document.getElementById('hfZoomImg');
  var heroFlowLeftEl=document.querySelector('.hero-flow-left'),heroFlowEl=document.querySelector('.hero-flow'),shopHeroEl=document.querySelector('.shop-hero');
  var carouselTitle=document.getElementById('hfCarouselTitle');
  var activeTitle=document.getElementById('hfActiveTitle');
  if(!stage||!track||!dotsBox)return;
  var zoomed=false;

  var ITEMS=[
    {src:'assets/img/xbox.png',name:'Manette XBOX 25 — Édition translucide',
      desc:"Coque translucide verte, croix directionnelle et gâchettes texturées. Compatible PC et consoles Xbox récentes. Testée, bon état général."},
    {src:'assets/img/mobile.png',name:'Manette PS5 — Édition spéciale',
      desc:"Finition bicolore blanc et bleu, retours haptiques et gâchettes adaptatives fonctionnels. Vendue avec garantie 1 mois."},
    {src:'assets/img/gearsofwar.png',name:'Manette Xbox — Gears of War : E-Day',
      desc:"Édition limitée aux finitions sombres et accents rouges : bouton X translucide, joysticks et gâchettes translucides, emblème Crimson Omen gravé sur le capot. Compatible Xbox, PC et mobiles, jusqu'à 40h d'autonomie sur piles AA."},
    {src:'assets/img/iphone18promax.png',name:'iPhone 18 Pro Max — 1 To',
      desc:"Coloris argent, bloc photo triple capteur, écran et châssis vérifiés avant la mise en vente. Batterie testée, débloqué tout opérateur."},
    {src:'assets/img/xboxseriesx25.png',name:'Xbox Series X — Édition 25 ans',
      desc:"Console et manette assorties en coque translucide verte, avec le logo Xbox rétroéclairé. Vendue avec son câble d'alimentation, testée et fonctionnelle.",
      imgScale:1.15}, // agrandie (à l'échelle, sans déformer) pour qu'elle paraisse un peu plus grande/haute que les autres, sans déborder
    {src:'assets/img/ps5-dualsense-gta6.png',name:'Manette PS5 DualSense — Édition GTA VI',
      desc:"Finition dégradée bleu/violet, logo « VI » gravé sur le pavé tactile, motifs griffures sur les coques. Pavé tactile et gâchettes adaptatives fonctionnels. Testée, bon état général."},
    {src:'assets/img/ps5-dualsense-wolverine.png',name:'Manette PS5 DualSense — Édition Wolverine',
      desc:"Finition noir et jaune griffures, joysticks et croix directionnelle jaunes, logo PlayStation gravé. Pavé tactile et gâchettes adaptatives fonctionnels. Testée, bon état général."},
    {src:'assets/img/ps5-dualsense-indigo.png',name:'Manette PS5 DualSense — Chroma Indigo',
      desc:"Finition dégradée violet/bleu nacrée, pavé tactile et gâchettes adaptatives fonctionnels. Testée, bon état général."}
  ];
  var n=ITEMS.length,slideEls=[],shownIdx=-1;
  var position=0,target=null,springV=0; // springV : vitesse du petit rebond à l'arrivée
  var dragging=false,lastX=0,dragBase=0;

  function shortestOffset(i,pos){
    var o=i-pos;o=((o%n)+n)%n;if(o>n/2)o-=n;return o;
  }

  function jumpTo(i){
    var diff=i-position;diff=((diff%n)+n)%n;if(diff>n/2)diff-=n;
    springV=0;target=position+diff;
  }

  var EDGE=n/2; // offset au point de recouvrement (l'image y est invisible -> pas de saut visible)
  // largeur de la fenêtre lue une seule fois (et mise à jour au resize), jamais à
  // chaque frame/carte : la lire 8 fois par frame pendant un glissé rapide et
  // répété surchargeait le thread principal et provoquait des à-coups/décalages
  // visibles pendant l'animation.
  var isWide=window.innerWidth>860;
  window.addEventListener('resize',function(){isWide=window.innerWidth>860;});
  var edgeMaskEl=document.querySelector('.hf-edge-mask');
  // la carte "quasi invisible" que l'utilisateur voit à l'extrémité est celle
  // à l'offset EDGE-1 (opacité ~0.35-0.4 au repos, pas EDGE qui est déjà à
  // opacité 0 donc rien à masquer) : le masque démarre (transparent) pile au
  // bord droit de la carte juste avant elle (offset EDGE-2, encore bien
  // visible) et devient opaque pour la recouvrir. On mesure la position RÉELLE
  // (getBoundingClientRect) de cette carte-repère plutôt que de la recalculer
  // à la main : la carte est en 3D (rotateY + perspective), et sa largeur
  // projetée à l'écran ne correspond pas à largeur*scale — seul le navigateur
  // connaît sa vraie boîte. On ne lit qu'UNE carte (pas les 8), donc le coût
  // reste négligeable même appelé à chaque frame (nécessaire : figer la mesure
  // au seul instant du changement de carte active la désynchronisait pendant
  // le petit rebond du ressort d'arrivée).
  function repositionEdgeOverlay(activeIdx){
    if(!(edgeMaskEl||activeTitle)||!stageWrap||!slideEls.length)return;
    var anchorIdx=((activeIdx+EDGE-2)%n+n)%n;
    var anchorEl=slideEls[anchorIdx];
    if(!anchorEl)return;
    var er=anchorEl.getBoundingClientRect(),wr=stageWrap.getBoundingClientRect();
    var localX=er.right-wr.left;
    if(edgeMaskEl)edgeMaskEl.style.left=localX+'px';
    if(activeTitle)activeTitle.style.left=localX+'px';
  }
  function render(){
    var activeIdx=((Math.round(position)%n)+n)%n;
    var txMult=isWide?300:205, scaleBase=isWide?1.08:1.22, scaleFall=isWide?0.5:0.78;
    for(var i=0;i<slideEls.length;i++){
      var el=slideEls[i],offset=shortestOffset(i,position),abs=Math.abs(offset);
      var t=Math.min(abs/EDGE,1); // 0 au centre, 1 tout au bord (= invisible, jamais de saut brusque)
      var tx=offset*txMult,tz=-abs*150,rotY=-offset*20,scale=scaleBase-t*scaleFall;
      el.style.transform='translate(-50%,-50%) translateX('+tx+'px) translateZ('+tz+'px) rotateY('+rotY+'deg) scale('+scale+')';
      // la carte au premier plan ne doit jamais paraître transparente, même pendant
      // le petit rebond d'arrivée (une micro-déviation du centre ne doit pas se voir).
      // Fondu plus doux (exposant < 1) pour que les cartes plus loin sur les côtés
      // restent visibles -> jusqu'à 5 cartes perçues en même temps avec 5 produits.
      el.style.opacity=t<0.07?'1':String(Math.max(0,Math.pow(1-t,0.6)));
      el.style.zIndex=String(Math.round(100-abs*10));
      el.style.pointerEvents=t<0.97?'auto':'none';
      // l'ombre portée (drop-shadow) est l'étape la plus coûteuse du rendu : on
      // l'épargne complètement sur les cartes presque invisibles sur les côtés
      // (t>0.85), imperceptible pour l'œil mais qui évite de la recalculer pour
      // rien sur jusqu'à la moitié des cartes à chaque frame.
      if(t>0.85){
        if(el.style.filter)el.style.filter='';
      }else{
        var shadowOpac=Math.max(0,0.36*(1-t)),shadowBlur=26-Math.min(abs,3)*3,shadowY=16+abs*2;
        var brightness=abs<0.15?1:Math.max(.86,1-abs*0.05);
        el.style.filter='drop-shadow(0 '+shadowY+'px '+shadowBlur+'px rgba(30,46,20,'+shadowOpac+')) brightness('+brightness+')';
      }
    }
    var dots=dotsBox.querySelectorAll('.hf-dot');
    for(var d=0;d<dots.length;d++)dots[d].classList.toggle('on',d===activeIdx);
    repositionEdgeOverlay(activeIdx);

    if(activeIdx!==shownIdx){
      shownIdx=activeIdx;
      var item=ITEMS[activeIdx];
      if(activeTitle)activeTitle.textContent=item.name;
      [panelName,panelDesc].forEach(function(el){if(el)el.classList.add('out');});
      setTimeout(function(){
        if(shownIdx!==activeIdx)return;
        if(panelName){
          // affiche le nom en 2 lignes (article / édition) plutôt qu'une seule
          // ligne avec un tiret, qui se coupait n'importe où en retour à la ligne.
          var parts=item.name.split(' — ');
          panelName.innerHTML=parts.length>1?(parts[0]+'<br>'+parts.slice(1).join(' — ')):item.name;
        }
        if(panelDesc)panelDesc.textContent=item.desc;
        [panelName,panelDesc].forEach(function(el){if(el)el.classList.remove('out');});
      },220);
      // filet de sécurité : si jamais la carte active changeait pendant qu'on est
      // zoomé, l'image agrandie doit toujours représenter le même produit que le texte.
      if(zoomed&&zoomImg){zoomImg.src=item.src;zoomImg.alt=item.name;}
    }
  }

  // ressort amorti (légèrement sous-amorti -> petit rebond) qui amène la carte
  // visée pile en face, sans jamais s'arrêter entre deux cartes.
  var SPRING_K=0.00016,SPRING_D=0.0105;
  function tick(ts){
    if(tick._last==null)tick._last=ts;
    var dt=Math.min(32,ts-tick._last);tick._last=ts;
    if(dragging){ /* piloté par pointermove */ }
    else if(target!=null){
      var diff=position-target;
      springV+=(-SPRING_K*diff-SPRING_D*springV)*dt;
      position+=springV*dt;
      if(Math.abs(diff)<0.0012&&Math.abs(springV)<0.00035){position=target;target=null;springV=0;}
    }
    // sinon : rien à faire, pas de défilement automatique, la carte reste où elle est
    render();
    requestAnimationFrame(tick);
  }

  function openZoom(i){
    if(!stageWrap||!zoomImg)return;
    zoomed=true;
    var slideImg=slideEls[i]&&slideEls[i].querySelector('img');
    var startRect=slideImg?slideImg.getBoundingClientRect():null;
    // on épingle aussi le titre actif (coin du carrousel) avant qu'il ne
    // commence à s'effacer, pour pouvoir le faire "voyager" jusqu'au titre
    // du panneau de droite (voir plus bas).
    var titleStartRect=(activeTitle&&activeTitle.textContent)?activeTitle.getBoundingClientRect():null;
    var titleStartStyle=titleStartRect?getComputedStyle(activeTitle):null;
    zoomImg.src=ITEMS[i].src;zoomImg.alt=ITEMS[i].name;
    stageWrap.classList.add('is-zoomed');
    if(heroFlowLeftEl)heroFlowLeftEl.classList.add('is-zoomed');
    if(heroFlowEl){heroFlowEl.classList.add('hf-zoomed');heroFlowEl.classList.add('hf-show-desc');}
    if(shopHeroEl)shopHeroEl.classList.add('hf-zoomed');

    if(startRect&&startRect.width>0){
      // FLIP : on épingle d'abord l'image exactement là où était la carte cliquée
      // (même taille, même position), puis on relâche vers l'état final -> on a bien
      // l'impression que c'est la même image qui se déplace et grandit, pas une autre
      // qui apparaît par-dessus.
      zoomImg.style.transition='none';
      var finalRect=zoomImg.getBoundingClientRect();
      // une seule échelle (pas scaleX/scaleY séparés) : les deux boîtes n'ont pas le même
      // ratio largeur/hauteur, et une échelle différente par axe étirait l'image (elle se
      // "déformait") pendant l'animation au lieu de grandir proprement.
      var scale=Math.min(startRect.width/finalRect.width,startRect.height/finalRect.height);
      var startCx=startRect.left+startRect.width/2,startCy=startRect.top+startRect.height/2;
      var finalCx=finalRect.left+finalRect.width/2,finalCy=finalRect.top+finalRect.height/2;
      var dx=startCx-finalCx,dy=startCy-finalCy;
      zoomImg.style.opacity='1';
      zoomImg.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+scale+')';
      zoomImg.getBoundingClientRect(); // force le reflow avant de relâcher
      requestAnimationFrame(function(){
        zoomImg.style.transition='';
        zoomImg.style.transform='';
        zoomImg.style.opacity='';
      });
    }

    // FLIP du titre actif : un clone flottant part de l'emplacement du titre
    // dans le carrousel et glisse jusqu'à l'emplacement (déjà en place grâce
    // aux classes ajoutées ci-dessus) du titre dans le panneau de droite, où
    // le vrai #hfPanelName apparaît pendant ce temps -> impression que c'est
    // le même titre qui s'y déplace, plutôt qu'un qui disparaît et un autre
    // qui surgit ailleurs.
    if(titleStartRect&&titleStartRect.width>0&&panelName){
      var titleFinalRect=panelName.getBoundingClientRect();
      if(titleFinalRect.width>0){
        var floatTitle=document.createElement('div');
        floatTitle.textContent=activeTitle.textContent;
        var finalStyle=getComputedStyle(panelName);
        floatTitle.style.cssText='position:fixed;margin:0;pointer-events:none;z-index:999;'+
          'left:'+titleStartRect.left+'px;top:'+titleStartRect.top+'px;width:'+titleStartRect.width+'px;height:'+titleStartRect.height+'px;'+
          'font-family:'+titleStartStyle.fontFamily+';font-weight:'+titleStartStyle.fontWeight+';font-size:'+titleStartStyle.fontSize+';'+
          'line-height:'+titleStartStyle.lineHeight+';color:'+titleStartStyle.color+';text-align:right;opacity:1';
        document.body.appendChild(floatTitle);
        floatTitle.getBoundingClientRect(); // force le reflow avant de relâcher
        requestAnimationFrame(function(){
          floatTitle.style.transition='left .45s cubic-bezier(.22,.8,.25,1),top .45s cubic-bezier(.22,.8,.25,1),width .45s cubic-bezier(.22,.8,.25,1),font-size .45s cubic-bezier(.22,.8,.25,1),color .45s ease,opacity .3s ease .18s';
          floatTitle.style.left=titleFinalRect.left+'px';
          floatTitle.style.top=titleFinalRect.top+'px';
          floatTitle.style.width=titleFinalRect.width+'px';
          floatTitle.style.height=titleFinalRect.height+'px';
          floatTitle.style.textAlign=finalStyle.textAlign;
          floatTitle.style.fontSize=finalStyle.fontSize;
          floatTitle.style.color=finalStyle.color;
          floatTitle.style.opacity='0';
        });
        setTimeout(function(){floatTitle.remove();},520);
      }
    }
  }
  function closeZoom(){
    zoomed=false;
    if(stageWrap)stageWrap.classList.remove('is-zoomed');
    if(heroFlowLeftEl)heroFlowLeftEl.classList.remove('is-zoomed');
    if(heroFlowEl){heroFlowEl.classList.remove('hf-zoomed');heroFlowEl.classList.remove('hf-show-desc');}
    if(shopHeroEl)shopHeroEl.classList.remove('hf-zoomed');
  }
  // sur l'image agrandie : un tap simple affiche/masque la description
  // (glisse de haut en bas à l'ouverture, remonte si on re-clique) ;
  // un glisser vertical plus large ferme le zoom.
  var zoomDragging=false,zoomStartY=0,zoomMoved=0;
  if(zoomImg){
    zoomImg.addEventListener('pointerdown',function(e){zoomDragging=true;zoomStartY=e.clientY;zoomMoved=0;zoomImg.setPointerCapture(e.pointerId);});
    zoomImg.addEventListener('pointermove',function(e){if(!zoomDragging)return;zoomMoved=Math.max(zoomMoved,Math.abs(e.clientY-zoomStartY));});
    zoomImg.addEventListener('pointerup',function(e){
      if(!zoomDragging)return;zoomDragging=false;
      if(zoomMoved>24){
        closeZoom();
      }else if(zoomMoved<10&&heroFlowEl){
        if(heroFlowEl.classList.contains('hf-show-desc')){
          // la description est affichée : on quitte tout de suite le mode
          // plein écran (pas d'attente), la description se referme en même
          // temps que le reste
          heroFlowEl.classList.remove('hf-show-desc');
          closeZoom();
        }else{
          heroFlowEl.classList.add('hf-show-desc');
        }
      }
    });
    zoomImg.addEventListener('pointercancel',function(){zoomDragging=false;});
  }
  document.addEventListener('keydown',function(e){if(zoomed&&e.key==='Escape')closeZoom();});

  /* titre "Les éditions spéciales" collé à gauche au-dessus du carrousel :
     cliquer dessus zoome sur la carte active, et il s'efface en fondu
     quand une carte est agrandie. */
  if(carouselTitle&&heroFlowLeftEl){
    carouselTitle.addEventListener('click',function(){
      if(zoomed)return;
      var activeIdx=((Math.round(position)%n)+n)%n;
      position=activeIdx;target=null;springV=0;render();
      openZoom(activeIdx);
    });
  }

  ITEMS.forEach(function(item,i){
    var el=document.createElement('div');
    el.className='hf-slide';
    var img=document.createElement('img');
    img.src=item.src;img.alt=item.name;img.loading='lazy';
    if(item.imgScale&&item.imgScale!==1)img.style.transform='scale('+item.imgScale+')'; // agrandissement propre (uniforme, pas de déformation), propre à ce produit
    el.appendChild(img);
    track.appendChild(el);
    slideEls.push(el);
    var dot=document.createElement('button');
    dot.className='hf-dot'+(i===0?' on':'');
    dot.type='button';
    dot.addEventListener('click',function(){if(!zoomed)jumpTo(i);});
    dotsBox.appendChild(dot);
  });
  render();
  requestAnimationFrame(tick);

  var totalMoved=0;
  stage.addEventListener('pointerdown',function(e){
    if(zoomed)return; // le carrousel ne doit jamais bouger pendant qu'une carte est agrandie
    dragging=true;target=null;springV=0;lastX=e.clientX;totalMoved=0;
    dragBase=position; // point de départ du geste : on ne pourra pas aller au-delà d'une carte de part et d'autre
    stage.classList.add('dragging');
    stage.setPointerCapture(e.pointerId);
  });
  var DRAG_DIV=620; // plus c'est grand, plus il faut glisser loin pour avancer d'une carte
  stage.addEventListener('pointermove',function(e){
    if(!dragging||zoomed)return;
    var dx=e.clientX-lastX;
    totalMoved+=Math.abs(dx);
    var raw=position-dx/DRAG_DIV;
    // ne jamais dépasser la carte immédiatement voisine, même en tirant très loin
    position=Math.max(dragBase-1,Math.min(dragBase+1,raw));
    lastX=e.clientX;
  });
  function endDrag(wasTap,tapX,tapY){
    if(!dragging)return;
    dragging=false;stage.classList.remove('dragging');
    if(totalMoved<10){
      // un tout petit mouvement (tremblement de la souris) : on reste sur place
      springV=0;target=Math.round(position);
      // clic franc (pas un glisser) : zoom si c'est la carte active, sinon on la recentre
      // (fait ici, et pas via un listener "click" sur la carte, car setPointerCapture
      //  sur la scène retargete le click vers la scène et non vers l'enfant visé)
      if(wasTap){
        var el=document.elementFromPoint(tapX,tapY);
        var slideEl=el&&el.closest?el.closest('.hf-slide'):null;
        var idx=slideEl?slideEls.indexOf(slideEl):-1;
        if(idx>-1){
          var activeIdx=((Math.round(position)%n)+n)%n;
          if(idx===activeIdx){
            // on fige la position pile sur cette carte avant d'ouvrir le zoom :
            // le texte (basé sur la position) et l'image (basée sur idx) ne peuvent
            // alors plus jamais désigner deux produits différents.
            position=idx;target=null;springV=0;render();
            openZoom(idx);
          }else jumpTo(idx);
        }
      }
    }else{
      // un vrai glisser (même tout petit) change de carte : pas besoin de passer la moitié
      // du chemin, juste d'avoir bougé dans une direction. Mais jamais plus d'une carte
      // d'un coup (la position est de toute façon bornée à dragBase ± 1 pendant le geste).
      var moveDiff=position-dragBase;
      var dir=moveDiff>0.0008?1:(moveDiff<-0.0008?-1:0);
      springV=0;target=dragBase+dir;
    }
  }
  stage.addEventListener('pointerup',function(e){endDrag(true,e.clientX,e.clientY);});
  stage.addEventListener('pointercancel',function(){endDrag(false);});
})();

/* scrub photo au survol : déplacer la souris de gauche à droite sur la
   photo d'une carte fait défiler ses images (gauche = 1ère, droite = dernière),
   avec un fondu entre les images, et retour à la 1ère image en sortant. */
(function(){
  var grid=document.getElementById('grid');
  if(!grid)return;
  // sur mobile/tactile, un tap peut déclencher un mousemove synthétique et
  // faire changer la photo de la carte de façon imprévisible : on désactive
  // complètement ce défilement au survol sur les écrans tactiles, la photo
  // de base reste affichée.
  if(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches)return;
  function setSlide(media,idx){
    var slides=media.querySelectorAll('.scrub-slide');
    for(var i=0;i<slides.length;i++)slides[i].classList.toggle('is-on',i===idx);
  }
  grid.addEventListener('mousemove',function(e){
    var media=e.target.closest&&e.target.closest('.card-media.has-scrub');
    if(!media)return;
    var slides=media.querySelectorAll('.scrub-slide');
    if(slides.length<2)return;
    var rect=media.getBoundingClientRect();
    var relX=(e.clientX-rect.left)/rect.width;
    var idx=Math.min(slides.length-1,Math.max(0,Math.floor(relX*slides.length)));
    setSlide(media,idx);
  });
  grid.addEventListener('mouseout',function(e){
    var media=e.target.closest&&e.target.closest('.card-media.has-scrub');
    if(!media)return;
    if(media.contains(e.relatedTarget))return;
    setSlide(media,0);
  });
})();

/* L'ouverture de l'éditeur via ?edit=ID est gérée plus haut, uniquement
   après vérification du compte réparateur (voir verifyRepairer()). */

/* ════════════════════════════════════════════════
   GESTION DES APPAREILS BOUTIQUE (base de données)
   Onglet « Appareils (base de données) » de la fenêtre
   « Gérer les articles ». Agit directement sur les tables
   Supabase appareils_base / stock_appareils / photos, qui
   alimentent déjà la boutique via loadDbArts() plus haut.
   Écritures réservées au réparateur authentifié (voir
   readRepairerSession()) — la fenêtre n'est de toute façon
   accessible qu'après enableAdminUI().
   ════════════════════════════════════════════════ */
var gsTab='site';
var gsBaseList=null,gsStockList=null,gsPhotoList=null,gsLoading=false;
var gsOpenId=null;
var GS_GRADES=[['neuf','Neuf'],['mod','Modifié'],['recA','Reconditionné grade A'],['recB','Reconditionné grade B'],['recC','Reconditionné grade C'],['occ','Occasion']];
var GS_CONN=['Non vérifié','USB-C','USB micro-B','USB-A','Lightning','Propriétaire'];

function gsAuthHeaders(json){
  var session=readRepairerSession();
  var h={apikey:SUPABASE_KEY,Authorization:'Bearer '+(session?session.access_token:SUPABASE_KEY)};
  if(json){h['Content-Type']='application/json';h['Prefer']='return=representation';}
  return h;
}
function gsRest(path,opts){
  opts=opts||{};
  return fetch(SUPABASE_URL+'/rest/v1/'+path,{
    method:opts.method||'GET',
    headers:gsAuthHeaders(opts.method&&opts.method!=='GET'),
    body:opts.body?JSON.stringify(opts.body):undefined
  }).then(function(res){
    if(!res.ok)return res.text().then(function(t){throw new Error(t||('Erreur '+res.status));});
    return res.status===204?null:res.json();
  });
}
function gsSetTab(tab){
  gsTab=tab;
  document.getElementById('mTabSite').classList.toggle('is-on',tab==='site');
  document.getElementById('mTabBase').classList.toggle('is-on',tab==='base');
  document.getElementById('mPaneSite').style.display=tab==='site'?'':'none';
  document.getElementById('mPaneBase').style.display=tab==='base'?'':'none';
  if(tab==='base'){
    if(gsBaseList===null&&!gsLoading)gsLoadAll();
    else gsRenderList();
  }
}
function gsLoadAll(){
  gsLoading=true;
  var box=document.getElementById('gsList');if(box)box.innerHTML='<div class="manage-empty">Chargement…</div>';
  Promise.all([
    gsRest('appareils_base?select=*'),
    gsRest('stock_appareils?select=*'),
    gsRest('photos?select=id,appareil_base_id,couleur,path,ordre&appareil_base_id=not.is.null')
  ]).then(function(r){
    gsBaseList=r[0]||[];gsStockList=r[1]||[];gsPhotoList=r[2]||[];
    gsLoading=false;
    gsRenderList();
  }).catch(function(e){
    gsLoading=false;
    if(box)box.innerHTML='<div class="manage-empty">Impossible de charger la base appareils.<br>'+escapeHtml(e.message||String(e))+'</div>';
  });
}
function gsCoulParse(v){
  if(!v)return [];
  try{var a=JSON.parse(v);return Array.isArray(a)?a.filter(function(x){return x&&x.nom;}).map(function(x){return {nom:String(x.nom),hex:x.hex||'',img:x.img||''};}):[];}catch(e){return [];}
}
function gsCoulJSON(list){return JSON.stringify(list.map(function(c){return {nom:c.nom,hex:c.hex||'',img:c.img||''};}));}
function gsSwatch(c){return '<span class="gs-swatch" style="background:'+(c.hex||'#ccc')+'"></span>';}
function gsIdentifiant(b){return [b.type,b.marque,b.modele].filter(Boolean).join('_').replace(/\s+/g,'_');}
function gsPhotoUrl(p){return SUPABASE_URL+'/storage/v1/object/public/photos/'+p;}

function gsRenderList(){
  var box=document.getElementById('gsList');if(!box)return;
  if(gsBaseList===null)return;
  var q=(document.getElementById('gsSearch').value||'').toLowerCase();
  var list=gsBaseList.filter(function(b){
    if(!q)return true;
    return [b.type,b.marque,b.modele].some(function(v){return (v||'').toLowerCase().indexOf(q)>-1;});
  }).sort(function(a,b){return (a.type+a.marque+a.modele).localeCompare(b.type+b.marque+b.modele);});
  if(!list.length){box.innerHTML='<div class="manage-empty">Aucun appareil trouvé.</div>';return;}
  box.innerHTML=list.map(function(b){
    var cols=gsCoulParse(b.couleur);
    var nPrix=gsStockList.filter(function(s){return s.appareil_base_id===b.id&&s.prix_vente!=null;}).length;
    var meta=[b.type,b.marque].filter(Boolean).join(' · ')+(cols.length?' · '+cols.length+' couleur'+(cols.length>1?'s':''):'')+(nPrix?' · '+nPrix+' prix défini'+(nPrix>1?'s':''):'');
    var img=cols[0]&&cols[0].img?'<img src="'+escapeHtml(gsPhotoUrl(cols[0].img))+'" alt="">':'<div class="gs-noimg"></div>';
    return '<div class="gs-row" onclick="gsOpenFiche(\''+b.id+'\')">'+img+'<div class="gs-info"><div class="gs-title">'+escapeHtml(b.modele)+'</div><div class="gs-meta">'+escapeHtml(meta)+'</div></div></div>';
  }).join('');
}

function gsOpenFiche(id){
  gsOpenId=id;
  gsRenderFiche();
  var el=document.getElementById('gsFiche');if(el)el.scrollIntoView({block:'nearest'});
}
function gsCloseFiche(){gsOpenId=null;gsRenderFiche();}
function gsRenderFiche(){
  var box=document.getElementById('gsFiche');if(!box)return;
  if(!gsOpenId){box.innerHTML='';return;}
  var b=gsBaseList.find(function(x){return x.id===gsOpenId;});
  if(!b){box.innerHTML='';return;}
  var cols=gsCoulParse(b.couleur);
  var h='<div class="gs-fiche"><div class="gs-fiche-head"><h3>'+escapeHtml((b.marque?b.marque+' ':'')+b.modele)+'</h3><button class="x" onclick="gsCloseFiche()">✕</button></div>';
  h+='<p class="gs-id">Identifiant : <code>'+escapeHtml(gsIdentifiant(b))+'</code></p>';
  h+='<div class="row2"><div class="field"><label>Description</label><textarea onchange="gsSaveMeta(\''+b.id+'\',\'description\',this.value)" placeholder="État général, particularités…">'+escapeHtml(b.description||'')+'</textarea></div>';
  h+='<div class="field"><label>Connectique</label><select onchange="gsSaveMeta(\''+b.id+'\',\'connectique\',this.value)">'+GS_CONN.map(function(c){return '<option'+(c===(b.connectique||'Non vérifié')?' selected':'')+'>'+c+'</option>';}).join('')+'</select></div></div>';
  cols.forEach(function(c,i){h+=gsColorCard(b,c,i,cols.length);});
  h+='<button type="button" class="btn ghost" style="margin-top:.8rem" onclick="gsAddColorPrompt(\''+b.id+'\')">+ Ajouter une couleur</button>';
  h+='</div>';
  box.innerHTML=h;
}
async function gsSaveMeta(id,field,val){
  var patch={};patch[field]=val.trim()?val.trim():null;
  try{
    await gsRest('appareils_base?id=eq.'+id,{method:'PATCH',body:patch});
    var b=gsBaseList.find(function(x){return x.id===id;});
    if(b)b[field]=patch[field];
  }catch(e){alert('Enregistrement impossible : '+e.message);}
}
function gsColorCard(b,c,idx,total){
  var ordre='<span class="gs-ordre"><button '+(idx===0?'disabled':'')+' onclick="gsMoveColor(\''+b.id+'\','+idx+',-1)" title="Monter">↑</button><button '+(idx===total-1?'disabled':'')+' onclick="gsMoveColor(\''+b.id+'\','+idx+',1)" title="Descendre">↓</button><span class="gs-badge">'+(idx+1)+'</span></span>';
  var actions='<span class="gs-col-actions"><button class="iconbtn" title="Supprimer la couleur" onclick="gsDelColor(\''+b.id+'\','+idx+')">🗑️</button></span>';
  var h='<div class="gs-color-card"><div class="gs-color-head">'+gsSwatch(c)+'<strong>'+escapeHtml(c.nom)+'</strong>'+ordre+actions+'</div>';
  h+=gsPriceGrid(b.id,c.nom);
  h+=gsPhotoGrid(b.id,c.nom);
  h+='</div>';
  return h;
}
async function gsMoveColor(baseId,idx,dir){
  var b=gsBaseList.find(function(x){return x.id===baseId;});if(!b)return;
  var list=gsCoulParse(b.couleur);var j=idx+dir;if(j<0||j>=list.length)return;
  var t=list[idx];list[idx]=list[j];list[j]=t;
  var json=gsCoulJSON(list);
  try{await gsRest('appareils_base?id=eq.'+baseId,{method:'PATCH',body:{couleur:json}});b.couleur=json;gsRenderFiche();gsRenderList();}
  catch(e){alert('Enregistrement impossible : '+e.message);}
}
async function gsAddColorPrompt(baseId){
  var nom=prompt('Nom de la nouvelle couleur (ex. Bleu nuit)');
  if(!nom||!nom.trim())return;
  var b=gsBaseList.find(function(x){return x.id===baseId;});if(!b)return;
  var list=gsCoulParse(b.couleur);
  if(list.some(function(c){return c.nom.toLowerCase()===nom.trim().toLowerCase();})){alert('Cette couleur existe déjà.');return;}
  list.push({nom:nom.trim(),hex:'',img:''});
  var json=gsCoulJSON(list);
  try{await gsRest('appareils_base?id=eq.'+baseId,{method:'PATCH',body:{couleur:json}});b.couleur=json;gsRenderFiche();gsRenderList();}
  catch(e){alert('Enregistrement impossible : '+e.message);}
}
async function gsDelColor(baseId,idx){
  var b=gsBaseList.find(function(x){return x.id===baseId;});if(!b)return;
  var list=gsCoulParse(b.couleur);var c=list[idx];if(!c)return;
  var photos=gsPhotoList.filter(function(p){return p.appareil_base_id===baseId&&(p.couleur||'')===c.nom;});
  if(!confirm('Supprimer la couleur « '+c.nom+' »'+(photos.length?' et ses '+photos.length+' photo(s)':'')+' ?'))return;
  list.splice(idx,1);
  var json=gsCoulJSON(list);
  try{
    await gsRest('appareils_base?id=eq.'+baseId,{method:'PATCH',body:{couleur:json}});
    for(var i=0;i<photos.length;i++)await gsDeletePhotoRow(photos[i],true);
    b.couleur=json;
    gsRenderFiche();gsRenderList();
  }catch(e){alert('Suppression impossible : '+e.message);}
}
function gsStockRow(baseId,coul,etat){
  return gsStockList.find(function(r){return r.appareil_base_id===baseId&&(r.couleur||'')===(coul||'')&&r.etat_vente===etat;});
}
/* la colonne stock_appareils.grade (A/B/C, utilisée par l'onglet Stock→Appareils
   existant) doit rester cohérente avec l'état de vente choisi ici. */
var GS_GRADE_CODE={recA:'A',recB:'B',recC:'C'};
function gsCellId(kind,baseId,coulEnc,etat){return 'gs-'+kind+'-'+baseId+'-'+coulEnc+'-'+etat;}
function gsPriceGrid(baseId,coul){
  var coulEnc=encodeURIComponent(coul||'');
  var cell=function(key,label){
    var row=gsStockRow(baseId,coul,key);
    var priceId=gsCellId('price',baseId,coulEnc,key),qtyId=gsCellId('qty',baseId,coulEnc,key);
    var priceVal=(row&&row.prix_vente!=null)?row.prix_vente:'';
    var qtyVal=row?(row.qte||0):'';
    var onchg='gsSaveGrade(\''+baseId+'\',\''+coulEnc+'\',\''+key+'\')';
    return '<div class="gs-grade-cell"><label>'+label+'</label>'+
      '<input id="'+priceId+'" inputmode="decimal" placeholder="Indisponible" value="'+priceVal+'" onchange="'+onchg+'">'+
      '<div class="gs-qty-row"><span>Qté</span><input id="'+qtyId+'" class="gs-qty-input" inputmode="numeric" placeholder="0" value="'+qtyVal+'" onchange="'+onchg+'"></div>'+
      '</div>';
  };
  return '<div class="gs-price-label">Prix (€) et quantité en stock, par état — prix vide = indisponible en boutique</div><div class="gs-price-grid">'+GS_GRADES.map(function(g){return cell(g[0],g[1]);}).join('')+'</div>';
}
async function gsSaveGrade(baseId,coulEnc,etat){
  var coul=decodeURIComponent(coulEnc||'');
  var priceEl=document.getElementById(gsCellId('price',baseId,coulEnc,etat));
  var qtyEl=document.getElementById(gsCellId('qty',baseId,coulEnc,etat));
  if(!priceEl||!qtyEl)return;
  var pv=parseFloat(String(priceEl.value).replace(',','.'));
  var prix=isNaN(pv)||pv<=0?null:pv;
  var qv=parseInt(qtyEl.value,10);
  var qte=isNaN(qv)||qv<0?0:qv;
  var grade=GS_GRADE_CODE[etat]||null;
  var b=gsBaseList.find(function(x){return x.id===baseId;});if(!b)return;
  var existing=gsStockRow(baseId,coul,etat);
  try{
    if(existing){
      await gsRest('stock_appareils?id=eq.'+existing.id,{method:'PATCH',body:{prix_vente:prix,qte:qte,grade:grade,en_boutique:prix!=null}});
      existing.prix_vente=prix;existing.qte=qte;existing.grade=grade;existing.en_boutique=prix!=null;
    }else if(prix!=null||qte>0){
      var nom=[b.type,b.marque,b.modele,coul].filter(Boolean).join(' · ');
      var rows=await gsRest('stock_appareils',{method:'POST',body:{nom:nom,appareil:b.type,categorie:b.marque,modele:b.modele,appareil_base_id:baseId,couleur:coul||null,etat_vente:etat,prix_vente:prix,qte:qte,res:0,grade:grade,en_boutique:prix!=null}});
      if(rows&&rows[0])gsStockList.push(rows[0]);
    }
  }catch(e){alert('Enregistrement impossible : '+e.message);}
}
function gsPhotosFor(baseId,coul){
  return gsPhotoList.filter(function(p){return p.appareil_base_id===baseId&&(p.couleur||'')===(coul||'');}).sort(function(a,b){return (a.ordre||0)-(b.ordre||0);});
}
function gsPhotoGrid(baseId,coul){
  var photos=gsPhotosFor(baseId,coul);
  var cells=photos.map(function(p){
    return '<div class="gs-photo-cell"><img src="'+escapeHtml(gsPhotoUrl(p.path))+'" alt=""><button class="gs-photo-del" title="Retirer" onclick="gsDeletePhoto(\''+p.id+'\')">✕</button></div>';
  }).join('');
  var add='<label class="gs-photo-add" title="Ajouter une photo">+<input type="file" accept="image/*" onchange="gsUploadPhoto(\''+baseId+'\',\''+encodeURIComponent(coul||'')+'\',this)"></label>';
  return '<div class="gs-photo-grid">'+cells+add+'</div>';
}
async function gsUploadPhoto(baseId,coulEnc,input){
  var f=input.files&&input.files[0];if(!f)return;
  var coul=decodeURIComponent(coulEnc||'');
  var session=readRepairerSession();
  if(!session){alert('Session réparateur expirée, reconnecte-toi puis réessaie.');return;}
  var ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
  var path='modeles/'+baseId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
  try{
    var up=await fetch(SUPABASE_URL+'/storage/v1/object/photos/'+path,{
      method:'POST',
      headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':f.type||'image/jpeg'},
      body:f
    });
    if(!up.ok)throw new Error(await up.text());
    var existing=gsPhotosFor(baseId,coul);
    var ordre=existing.length?Math.max.apply(null,existing.map(function(p){return p.ordre||0;}))+1:0;
    var rows=await gsRest('photos',{method:'POST',body:{appareil_base_id:baseId,couleur:coul||null,path:path,ordre:ordre}});
    if(rows&&rows[0])gsPhotoList.push(rows[0]);
    gsRenderFiche();gsRenderList();
  }catch(e){alert('Envoi de la photo impossible : '+e.message);}
  input.value='';
}
async function gsDeletePhotoRow(p,skipRerender){
  var session=readRepairerSession();
  try{
    await fetch(SUPABASE_URL+'/storage/v1/object/photos/'+p.path,{method:'DELETE',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+(session?session.access_token:SUPABASE_KEY)}});
  }catch(e){ /* le fichier a pu déjà disparaître : on continue quand même */ }
  await gsRest('photos?id=eq.'+p.id,{method:'DELETE'});
  gsPhotoList=gsPhotoList.filter(function(x){return x.id!==p.id;});
  if(!skipRerender){gsRenderFiche();gsRenderList();}
}
function gsDeletePhoto(id){
  var p=gsPhotoList.find(function(x){return x.id===id;});if(!p)return;
  if(!confirm('Retirer cette photo ?'))return;
  gsDeletePhotoRow(p).catch(function(e){alert('Suppression impossible : '+e.message);});
}
