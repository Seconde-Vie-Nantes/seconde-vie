/* ════════════════════════════════════════════════
   SECONDE VIE — Page article (article.html?id=…)
   ════════════════════════════════════════════════ */
var PRICE_KEYS=['neuf','mod','recA','recB','recC','occ'];
var PS_FALLBACK='https://media.direct.playstation.com/is/image/psdglobal/FallbackImage';

function getBrand(a){if(a&&a.brand)return a.brand;var t=a&&a.title||'';if(/iphone/i.test(t))return 'iPhone';if(/samsung|galaxy/i.test(t))return 'Samsung';if(/ps5|ps4|playstation|dualsense/i.test(t))return 'PlayStation';if(/xbox/i.test(t))return 'Xbox';if(/nintendo|switch/i.test(t))return 'Nintendo';return null;}
function bClass(b){return b?'brand-'+b.toLowerCase().replace(/[^a-z0-9]/g,''):'';}
function normColors(arr){if(!arr)return [];return arr.map(function(c){if(typeof c==='string')return {name:c,hex:'#cccccc',imgs:[],imgsMod:[],prix:{}};return {name:c.name,hex:c.hex||'#cccccc',imgs:(c.imgs||[]).slice(),imgsMod:(c.imgsMod||[]).slice(),prix:c.prix||{}};});}
function escapeHtml(s){return (s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

var arts;
(function(){
  try{
    var savedV=localStorage.getItem('sv_version');
    var saved=localStorage.getItem('sv_arts');
    if(saved && String(savedV)===String(DATA_VERSION)){arts=JSON.parse(saved);}
    else{arts=DEF.slice();}
  }catch(e){arts=DEF.slice();}
})();

function getParam(name){var m=new RegExp('[?&]'+name+'=([^&]*)').exec(location.search);return m?decodeURIComponent(m[1]):null;}

/* ─── Appareils importés depuis Supabase (base appareils du réparateur) ─── */
var SUPABASE_URL='https://bagucelglclcssoclyaw.supabase.co';
var SUPABASE_KEY='sb_publishable_AMjguQV7hN0iXFLhhUhIiw_kgsK9B3O';
var DB_CAT_MAP={'Manette':'Manette','Console':'Console','Téléphone':'Smartphone','Smartphone':'Smartphone','Ordinateur':'PC / Mac','PC':'PC / Mac','Jeu':'Jeu vidéo','Enceinte':'Enceinte'};
function dbCatFor(appareil){return DB_CAT_MAP[appareil]||'Accessoire';}
/* Fusionne toutes les lignes stock_appareils d'un même appareil_base_id
   (une ligne par couleur × état) en UNE seule fiche article, avec ses
   vraies couleurs/photos et un prix par état — même logique que la
   fusion utilisée pour les cartes de la page boutique (assets/vente.js),
   pour que la fiche détail affiche la même chose que la carte sur
   laquelle le client a cliqué. */
/* Couleurs officielles (nom + hex) du modèle, chargées dans startArticle()
   (appareils_base.couleur) — mêmes helpers que assets/vente.js, pour que
   la fiche détail affiche la vraie teinte plutôt qu'un gris générique. */
var BASE_COULEURS_ART=[];
function nzLoc(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function hexForCouleurArt(cname){
  if(!BASE_COULEURS_ART.length)return '#cccccc';
  var n=nzLoc(cname);
  var m=BASE_COULEURS_ART.find(function(c){return nzLoc(c.nom)===n;});
  return (m&&m.hex)||'#cccccc';
}
function dbGroupToArticle(baseId,rows){
  var r0=rows[0];
  var everPriced=rows.some(function(r){return r.prix_vente!=null;});
  if(!everPriced)return null;
  var colorsMap={},order=[];
  rows.forEach(function(r){
    var cname=r.couleur||'Unique';
    if(!colorsMap[cname]){colorsMap[cname]={name:cname,hex:hexForCouleurArt(cname),imgs:[],imgsMod:[],prix:{}};order.push(cname);}
    var c=colorsMap[cname];
    if(Array.isArray(r.photos)&&r.photos.length&&!c.imgs.length)c.imgs=r.photos;
    var dispo=r.prix_vente!=null&&((r.qte||0)-(r.res||0))>0;
    if(dispo)c.prix[r.etat_vente]=r.prix_vente;
  });
  var colors=order.map(function(k){return colorsMap[k];});
  var sold=colors.every(function(c){return !Object.keys(c.prix).length;});
  var title=[r0.appareil,r0.modele].filter(Boolean).join(' ');
  /* Quantité totale en stock pour ce modèle, TOUTES couleurs confondues
     (la couleur n'entre pas en compte dans l'indication "quantité limitée"
     / "disponible" affichée sur la fiche article). */
  var stockQty=rows.reduce(function(sum,r){return sum+Math.max((r.qte||0)-(r.res||0),0);},0);
  return {id:'db_'+baseId,title:title,cat:dbCatFor(r0.appareil),brand:r0.categorie,
    colors:colors,sold:sold,vedette:false,draft:false,_fromDb:true,desc:r0.description||undefined,stockQty:stockQty};
}
function startArticle(){
  var id=getParam('id');
  if(id&&id.indexOf('db_')===0){
    var baseId=id.slice(3);
    /* id = 'db_'+appareil_base_id (voir assets/vente.js) : on va chercher
       TOUTES les lignes de ce même appareil, pas une seule ligne par son
       propre id — sinon les autres couleurs/états n'apparaissent pas.
       On complète aussi avec le catalogue (photos) : un appareil sans
       prix/stock doit quand même afficher sa fiche, marquée Rupture. */
    Promise.all([
      fetch(SUPABASE_URL+'/rest/v1/boutique_appareils?select=*&appareil_base_id=eq.'+encodeURIComponent(baseId),
        {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];}),
      fetch(SUPABASE_URL+'/rest/v1/boutique_catalogue?select=*&appareil_base_id=eq.'+encodeURIComponent(baseId),
        {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];}),
      fetch(SUPABASE_URL+'/rest/v1/appareils_base?select=couleur&id=eq.'+encodeURIComponent(baseId),
        {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}}).then(function(res){return res.ok?res.json():[];}).catch(function(){return [];})
    ]).then(function(results){
      var liveRows=results[0],catalogRows=results[1],baseRows=results[2];
      BASE_COULEURS_ART=[];
      if(baseRows&&baseRows[0]&&baseRows[0].couleur){
        try{var list=JSON.parse(baseRows[0].couleur);if(Array.isArray(list))BASE_COULEURS_ART=list;}catch(e){}
      }
      var art=liveRows&&liveRows.length?dbGroupToArticle(baseId,liveRows):null;
      if(catalogRows&&catalogRows.length){
        if(!art){
          var r0=catalogRows[0];
          var title=[r0.type,r0.modele].filter(Boolean).join(' ');
          art={id:'db_'+baseId,title:title,cat:dbCatFor(r0.type),brand:r0.marque,
            colors:[],sold:true,vedette:false,draft:false,_fromDb:true,desc:r0.description||undefined};
        }
        catalogRows.forEach(function(r){
          var cname=r.couleur||'Unique';
          var already=art.colors.some(function(c){return c.name===cname;});
          if(!already)art.colors.push({name:cname,hex:hexForCouleurArt(cname),imgs:Array.isArray(r.photos)?r.photos:[],imgsMod:[],prix:{}});
        });
        art.sold=art.colors.every(function(c){return !Object.keys(c.prix).length;});
      }
      if(art)arts.push(art);
    }).catch(function(){}).then(function(){loadArticle();});
  }else{
    loadArticle();
  }
}

/* ─── Mode admin : réservé au compte réparateur connecté ───
   L'ancien mode « admin » public (bouton + flag localStorage accessibles
   à n'importe quel visiteur) a été retiré. Le statut admin est vérifié
   auprès de Supabase, avec le jeton de session du compte connecté,
   contre la table `repairers` (protégée par une policy RLS
   user_id = auth.uid()) : un client ne peut jamais l'obtenir, même en
   modifiant le localStorage ou l'URL dans son navigateur. */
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
function applyAdmin(){
  var session=readRepairerSession();
  if(!session)return;
  fetch(SUPABASE_URL+'/rest/v1/repairers?select=user_id&user_id=eq.'+encodeURIComponent(session.user.id),
    {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token}})
    .then(function(res){return res.ok?res.json():[];})
    .then(function(rows){if(rows&&rows.length)document.body.classList.add('admin');})
    .catch(function(){});
}

/* ─── Galerie (carrousel) ─── */
var gallery=[],galIndex=0,galCat='',galSold=false;
function buildGallery(imgs,fallback,cat,sold){
  gallery=(imgs&&imgs.length)?imgs.slice():(fallback?[fallback]:[]);
  galIndex=0;galCat=cat;galSold=sold;
  renderGallery();
}
function glassifyGalleryArrows(){
  if(typeof liquidGlass!=='function')return;
  document.querySelectorAll('.gal-nav:not([data-lg-applied])').forEach(function(el){
    el.dataset.lgApplied='1';
    liquidGlass(el,{scale:-70,chroma:6,border:0.12,mapBlur:10,blur:4,saturate:1.4,fallbackBlur:10});
  });
}
window.addEventListener('load',glassifyGalleryArrows);
function renderGallery(){
  var m=document.getElementById('media');m.innerHTML='';
  if(!gallery.length){m.innerHTML='<span class="ph">'+(EMOJI[galCat]||'📦')+'</span>';}
  else{
    // piste glissante : toutes les images côte à côte
    var track=document.createElement('div');track.className='gal-track';
    track.style.width=(gallery.length*100)+'%';
    track.style.transform='translateX(-'+(galIndex*(100/gallery.length))+'%)';
    gallery.forEach(function(src){
      var slide=document.createElement('div');slide.className='gal-slide';slide.style.width=(100/gallery.length)+'%';
      var img=document.createElement('img');img.src=src;img.alt='';img.draggable=false;img.style.webkitUserDrag='none';img.style.userSelect='none';
      img.onerror=function(){slide.innerHTML='<span class="ph">'+(EMOJI[galCat]||'📦')+'</span>';};
      slide.appendChild(img);track.appendChild(slide);
    });
    m.appendChild(track);
    if(gallery.length>1){
      var prev=document.createElement('button');prev.className='gal-nav gal-prev';prev.innerHTML='‹';prev.setAttribute('aria-label','Photo précédente');
      prev.onclick=function(e){e.preventDefault();galIndex=(galIndex-1+gallery.length)%gallery.length;slideTo(track);};
      var next=document.createElement('button');next.className='gal-nav gal-next';next.innerHTML='›';next.setAttribute('aria-label','Photo suivante');
      next.onclick=function(e){e.preventDefault();galIndex=(galIndex+1)%gallery.length;slideTo(track);};
      m.appendChild(prev);m.appendChild(next);
      glassifyGalleryArrows();
      var dots=document.createElement('div');dots.className='gal-dots';
      for(var d=0;d<gallery.length;d++){(function(di){var dot=document.createElement('span');dot.className='gal-dot'+(di===galIndex?' on':'');dot.onclick=function(){galIndex=di;slideTo(track);updateDots(dots);};dots.appendChild(dot);})(d);}
      m.appendChild(dots);
      // glissement tactile (swipe)
      enableSwipe(m,track);
      m._dots=dots;
    }
  }
  if(galSold){var s=document.createElement('div');s.className='media-sold';s.innerHTML='<span>Rupture de stock</span>';m.appendChild(s);}
}
function slideTo(track){
  track.style.transform='translateX(-'+(galIndex*(100/gallery.length))+'%)';
  var m=document.getElementById('media');if(m&&m._dots)updateDots(m._dots);
}
function updateDots(dots){
  var ds=dots.querySelectorAll('.gal-dot');
  for(var i=0;i<ds.length;i++)ds[i].className='gal-dot'+(i===galIndex?' on':'');
}
function enableSwipe(m,track){
  var x0=null;
  m.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
  m.addEventListener('touchend',function(e){
    if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;
    if(Math.abs(dx)>40){if(dx<0)galIndex=(galIndex+1)%gallery.length;else galIndex=(galIndex-1+gallery.length)%gallery.length;slideTo(track);}
    x0=null;
  },{passive:true});
}

function loadArticle(){
  var id=getParam('id');
  var a=null;for(var i=0;i<arts.length;i++)if(String(arts[i].id)===String(id)){a=arts[i];break;}
  var root=document.getElementById('articleRoot');
  if(!a){
    document.title='Article introuvable — Seconde Vie';
    root.innerHTML='<div class="empty"><div class="big">🌿</div><p>Cet article n\'existe pas ou n\'est plus disponible.</p></div>';
    if(window.hideSkeleton)hideSkeleton();
    return;
  }
  document.title=a.title+' — Seconde Vie';
  var brand=getBrand(a);
  var etats=gradesFor(a.cat);
  var BOITE_SUP=10;

  // Normalise les versions (compat : pas de versions → 1 version depuis colors)
  var versions;
  if(a.versions&&a.versions.length){versions=a.versions.map(function(v){return {title:v.title||'',desc:v.desc||'',link:v.link||'',colors:normColors(v.colors)};});}
  else{versions=[{title:'',desc:'',link:'',colors:normColors(a.colors)}];}

  var verSelector=(versions.length>1)?'<div class="ver-select" id="verSelect"></div>':'';
  var verDescBlock=(versions.length>1)?'<div class="ver-info" id="verInfo"></div>':'';

  var boiteBlock=a.boiteOption?'<label class="boite-opt" id="boiteOpt"><span class="boite-l"><input type="checkbox" id="boiteChk"><span><strong>📦 Avec boîte d\'origine</strong><br><small>Boîte constructeur incluse</small></span></span><span class="boite-p">+ '+BOITE_SUP+' €</span></label>':'';
  var cableBlock=a.cable?'<div class="cable-opt" id="cableOpt"><label class="cable-head"><input type="checkbox" id="cableChk"><span><strong>🔌 Ajouter un câble</strong>'+(a.cable.fixed?'<br><small>Côté appareil : '+escapeHtml(a.cable.fixed)+'</small>':'')+'</span></label><div class="cable-body" id="cableBody" style="display:none"></div></div>':'';
  var adminEdit=a._fromDb?'':'<div class="admin-only" style="margin-top:.5rem"><a class="btn-ghost is-on" href="boutique.html?edit='+encodeURIComponent(a.id)+'">✏️ Modifier cet article</a></div>';

  /* Indication de stock (visible uniquement sur la fiche article, pas sur
     la grille/l'accueil) : basée sur la quantité totale toutes couleurs
     confondues. 1 à 5 → "Quantité limitée", 6 et plus → "Disponible". */
  var stockBadge='';
  if(a._fromDb&&!a.sold&&typeof a.stockQty==='number'&&a.stockQty>0){
    var limited=a.stockQty<=5;
    stockBadge='<span class="stock-pill'+(limited?' is-limited':' is-available')+'">'+(limited?'Quantité limitée':'Disponible')+'</span>';
  }

  var compatBlock='';
  if(a.compat&&a.compat.length){
    var items=a.compat.map(function(x){
      var modes=x.modes?x.modes:[x.adapter?'Avec adaptateur':'Par câble'];
      var tags=modes.map(function(m){return '<span class="compat-mode">'+escapeHtml(m)+'</span>';}).join('');
      return '<li class="compat-item"><span class="compat-dev">'+escapeHtml(x.device)+'</span>'+tags+'</li>';
    }).join('');
    compatBlock='<div class="compat-block"><div class="dc-label">Compatible avec</div><ul class="compat-list">'+items+'</ul></div>';
  }

  var connBlock='';
  if(a.conn){var connArr=Array.isArray(a.conn)?a.conn:[a.conn];if(connArr.length){var ctags=connArr.map(function(c){return '<span class="conn-tag">'+escapeHtml(c)+'</span>';}).join('');connBlock='<div class="conn-block"><div class="dc-label">Connectique</div><div class="conn-tags">'+ctags+'</div></div>';}}

  var storageBlock='';
  if(a.storage&&a.storage.length){
    storageBlock='<div class="storage-block"><div class="dc-label">Stockage</div><div class="storage-pills" id="storagePills"></div></div>';
  }

  root.innerHTML=
    ''+
    '<div class="article-grid">'+
      '<div class="article-media-col">'+
        '<div class="article-media" id="media"></div>'+
        ((boiteBlock||cableBlock)?('<div class="media-options">'+boiteBlock+cableBlock+'</div>'):'')+
      '</div>'+
      '<div class="article-info">'+
        '<div class="article-title-row">'+
          (brand?'<span class="tag tag-brand '+bClass(brand)+'">'+brand+'</span>':'')+
          stockBadge+
          '<button class="fav-btn fav-btn-inline'+(favHas(a.id)?' is-on':'')+'" data-id="'+a.id+'" title="Ajouter aux favoris" onclick="favToggle(\''+a.id+'\')"><svg viewBox="0 0 24 24"><path d="M12 20.25c-.23 0-.46-.07-.66-.22C7.1 17.1 3 13.5 3 9.5 3 6.9 5.1 4.8 7.7 4.8c1.5 0 2.9.72 3.8 1.9.9-1.18 2.3-1.9 3.8-1.9C17.9 4.8 20 6.9 20 9.5c0 4-4.1 7.6-8.34 10.53-.2.15-.43.22-.66.22z"/></svg></button>'+
        '</div>'+
        '<h1 class="article-title">'+escapeHtml(a.title)+'</h1>'+
        (a.desc?'<p class="article-desc">'+escapeHtml(a.desc)+'</p>':'')+
        verSelector+
        verDescBlock+
        '<div class="article-colors" id="colorsBlock"></div>'+
        storageBlock+
        '<div class="selected-price" id="selPrice"></div>'+
        '<button class="add-cart-btn" id="addCartBtn" type="button">🛒 Ajouter au panier</button>'+
        '<div class="etat-list" id="etatList"></div>'+
        connBlock+
        compatBlock+
        adminEdit+
        '<div class="article-cta">📍 <strong>Disponible à Nantes</strong> — remise en main propre ou envoi Mondial Relay. Réservation au <strong>06 66 96 02 91</strong>.</div>'+
      '</div>'+
    '</div>';

  var selPrice=document.getElementById('selPrice');
  var etatListEl=document.getElementById('etatList');
  var colorsBlock=document.getElementById('colorsBlock');
  var boiteChk=document.getElementById('boiteChk');
  var curColor=null,curBase=null,storageSup=0,curGradeKey=null;
  var cableChk=document.getElementById('cableChk'),cablePrice=0,cableLenIdx=0,cableEmbIdx=0;

  function psFbFor(cols){return (/playstation|dualsense|ps5|ps4/i.test((a.brand||'')+(a.title||''))&&(!cols.length||!cols[0].imgs.length))?PS_FALLBACK:null;}
  function colorPrices(c){return (c&&c.prix)?c.prix:{};}
  function cableActive(){return a.cable&&curGradeKey!=='neuf'&&cableChk&&cableChk.checked;}
  var curTotal=null;
  function updateBigPrice(){
    var addCartBtn=document.getElementById('addCartBtn');
    if(curBase===null){
      selPrice.innerHTML='<span class="sp-amount" style="color:var(--faint);font-size:1.2rem">Indisponible</span>';
      curTotal=null;
      if(addCartBtn){addCartBtn.disabled=true;addCartBtn.textContent='🛒 Indisponible pour le moment';}
      return;
    }
    var total=curBase+storageSup+((a.boiteOption&&boiteChk&&boiteChk.checked)?BOITE_SUP:0)+(cableActive()?cablePrice:0);
    curTotal=total;
    selPrice.innerHTML='<span class="sp-amount">'+total+' €</span>';
    if(addCartBtn){addCartBtn.disabled=false;addCartBtn.classList.remove('is-added');addCartBtn.textContent='🛒 Ajouter au panier';}
  }
  var addCartBtn0=document.getElementById('addCartBtn');
  if(addCartBtn0)addCartBtn0.addEventListener('click',function(){
    cartAdd({id:a.id,title:a.title,price:curTotal});
    this.classList.add('is-added');this.textContent='✓ Ajouté au panier';
    var self=this;setTimeout(function(){self.classList.remove('is-added');self.textContent='🛒 Ajouter au panier';},1600);
  });
  // Construit le sélecteur câble (embout + longueur)
  function buildCableBody(){
    if(!a.cable)return;
    var body=document.getElementById('cableBody');if(!body)return;
    var embouts=a.cable.embouts||[],lengths=a.cable.lengths||[];
    var h='';
    if(embouts.length){
      h+='<div class="cable-row"><span class="cable-lbl">Embout (côté appareil)</span><div class="cable-pills" id="cbEmb"></div></div>';
    }
    if(lengths.length){
      h+='<div class="cable-row"><span class="cable-lbl">Longueur</span><div class="cable-pills" id="cbLen"></div></div>';
    }
    body.innerHTML=h;
    // embouts
    if(embouts.length){
      var eb=document.getElementById('cbEmb');
      embouts.forEach(function(t,i){
        var b=document.createElement('button');b.type='button';b.className='cable-pill'+(i===cableEmbIdx?' is-on':'');b.textContent=t;
        b.onclick=function(){cableEmbIdx=i;var all=eb.querySelectorAll('.cable-pill');for(var k=0;k<all.length;k++)all[k].classList.remove('is-on');b.classList.add('is-on');};
        eb.appendChild(b);
      });
    }
    // longueurs (avec prix)
    if(lengths.length){
      var lb=document.getElementById('cbLen');
      lengths.forEach(function(L,i){
        var b=document.createElement('button');b.type='button';b.className='cable-pill'+(i===cableLenIdx?' is-on':'');b.innerHTML=escapeHtml(L.len)+' <small>+'+L.price+'€</small>';
        b.onclick=function(){cableLenIdx=i;cablePrice=L.price||0;var all=lb.querySelectorAll('.cable-pill');for(var k=0;k<all.length;k++)all[k].classList.remove('is-on');b.classList.add('is-on');updateBigPrice();};
        lb.appendChild(b);
      });
      cablePrice=lengths[cableLenIdx]?(lengths[cableLenIdx].price||0):0;
    }
  }
  if(cableChk){
    cableChk.addEventListener('change',function(){
      document.getElementById('cableBody').style.display=cableChk.checked?'':'none';
      updateBigPrice();
    });
    buildCableBody();
  }
  // pastilles stockage
  if(a.storage&&a.storage.length){
    var spills=document.getElementById('storagePills');
    a.storage.forEach(function(st,si){
      var b=document.createElement('button');b.type='button';b.className='storage-pill'+(si===0?' is-on':'');
      b.innerHTML=escapeHtml(st.size)+(st.sup?' <small>+'+st.sup+'€</small>':'');
      b.onclick=function(){var all=spills.querySelectorAll('.storage-pill');for(var k=0;k<all.length;k++)all[k].classList.remove('is-on');b.classList.add('is-on');storageSup=st.sup||0;renderEtats();updateBigPrice();};
      spills.appendChild(b);
    });
    storageSup=a.storage[0].sup||0;
  }
  function renderEtats(){
    var prix=colorPrices(curColor),h='';
    etats.forEach(function(e,ei){
      var p=prix[e[0]];
      var shown=p?(p+storageSup):null;
      var priceHtml=shown?('<span class="etat-price">'+shown+' €</span>'):'<span class="etat-price etat-na">Indisponible</span>';
      h+='<button type="button" class="etat-row'+(p?' is-sel-able':' is-na')+'" data-etat="'+ei+'"'+(p?'':' disabled')+'><div><strong>'+e[1]+'</strong><br><span class="etat-desc">'+e[2]+'</span></div>'+priceHtml+'</button>';
    });
    etatListEl.innerHTML=h;
    var btns=etatListEl.querySelectorAll('.etat-row.is-sel-able');
    function selectEtat(btn){
      var all=etatListEl.querySelectorAll('.etat-row');for(var k=0;k<all.length;k++)all[k].classList.remove('is-selected');
      btn.classList.add('is-selected');
      var ei=parseInt(btn.getAttribute('data-etat'),10);
      var key=etats[ei][0];
      curGradeKey=key;
      curBase=prix[key]||null;
      // option câble indisponible pour le grade Neuf
      var cableOpt=document.getElementById('cableOpt');
      if(cableOpt){
        if(key==='neuf'){cableOpt.classList.add('is-disabled');if(cableChk){cableChk.checked=false;cableChk.disabled=true;}var cb=document.getElementById('cableBody');if(cb)cb.style.display='none';}
        else{cableOpt.classList.remove('is-disabled');if(cableChk)cableChk.disabled=false;}
      }
      updateBigPrice();
      // photos spécifiques au grade Modifié
      if(key==='mod'&&curColor.imgsMod&&curColor.imgsMod.length){
        buildGallery(curColor.imgsMod,null,a.cat,a.sold);
      }else{
        var imgs=(curColor.imgs&&curColor.imgs.length)?curColor.imgs:[];
        buildGallery(imgs,(!imgs.length?psFbFor([curColor]):null),a.cat,a.sold);
      }
    }
    for(var b=0;b<btns.length;b++)btns[b].addEventListener('click',function(){selectEtat(this);});
    if(btns.length){var cheap=btns[0],cheapP=Infinity;for(var cb=0;cb<btns.length;cb++){var ci=parseInt(btns[cb].getAttribute('data-etat'),10);var cp=prix[etats[ci][0]];if(cp&&cp<cheapP){cheapP=cp;cheap=btns[cb];}}selectEtat(cheap);}
    else{curBase=null;updateBigPrice();}
  }

  // Affiche une version donnée (couleurs + prix + photos + mini-desc)
  function showVersion(vi){
    var ver=versions[vi];
    var cols=ver.colors;
    var psFb=psFbFor(cols);
    var baseImgs=(cols.length&&cols[0].imgs)?cols[0].imgs:[];
    curColor=cols.length?cols[0]:{prix:{},imgs:[]};

    // titre + mini-description + lien de la version
    if(versions.length>1){
      var vi2=document.getElementById('verInfo');
      if(vi2){
        var h2='';
        if(ver.title)h2+='<div class="ver-title">'+escapeHtml(ver.title)+'</div>';
        if(ver.desc)h2+='<p class="ver-desc">'+escapeHtml(ver.desc)+'</p>';
        if(ver.link)h2+='<a class="ver-link" href="article.html?id='+encodeURIComponent(ver.link)+'">→ Voir cette version (annonce dédiée)</a>';
        vi2.innerHTML=h2;
      }
    }

    // pastilles couleurs
    if(cols.length){
      colorsBlock.style.display='';
      colorsBlock.innerHTML='<div class="dc-label">Couleurs disponibles</div><div class="dc-name" id="dcName">'+escapeHtml(cols[0].name)+' <small>(par défaut)</small></div><div class="dc-squares" id="dcSquares"></div>';
      var sq=document.getElementById('dcSquares'),nm=document.getElementById('dcName');
      cols.forEach(function(c,ci){
        var s=document.createElement('span');s.title=c.name;
        s.style.cssText='width:34px;height:34px;border-radius:6px;border:1px solid #000;background:'+c.hex+';cursor:pointer;display:inline-block;box-shadow:'+(ci===0?'0 0 0 2px var(--leaf)':'none');
        s.onclick=function(){
          var all=sq.querySelectorAll('span');for(var k=0;k<all.length;k++)all[k].style.boxShadow='none';
          s.style.boxShadow='0 0 0 2px var(--leaf)';
          nm.innerHTML=escapeHtml(c.name)+(ci===0?' <small>(par défaut)</small>':'');
          curColor=c;renderEtats();
          var imgs=(c.imgs&&c.imgs.length)?c.imgs:baseImgs;
          buildGallery(imgs,(!imgs.length&&psFb)?psFb:null,a.cat,a.sold);
        };
        sq.appendChild(s);
      });
    }else{colorsBlock.style.display='none';colorsBlock.innerHTML='';}

    renderEtats();
    buildGallery((curColor.imgs&&curColor.imgs.length)?curColor.imgs:[],psFb,a.cat,a.sold);
  }

  if(boiteChk)boiteChk.addEventListener('change',updateBigPrice);

  // Sélecteur de versions V1/V2/V3
  if(versions.length>1){
    var vs=document.getElementById('verSelect');
    function renderVerSelect(active){
      var h='';for(var i=0;i<versions.length;i++)h+='<button type="button" class="ver-pill'+(i===active?' is-on':'')+'" data-vi="'+i+'">V'+(i+1)+'</button>';
      vs.innerHTML=h;
      var bs=vs.querySelectorAll('.ver-pill');
      for(var b=0;b<bs.length;b++)bs[b].addEventListener('click',function(){var vi=parseInt(this.getAttribute('data-vi'),10);renderVerSelect(vi);showVersion(vi);});
    }
    renderVerSelect(0);
  }

  showVersion(0);
  applyAdmin();
  if(window.hideSkeleton)hideSkeleton();
}
startArticle();
applyAdmin();
