/* ════════════════════════════════════════════════
   SECONDE VIE — Fiche réparation dédiée
   (prestation.html?r=<slug>)
   Une URL unique par réparation du catalogue, avec le
   nom de la réparation dans l'URL (slug) — pour pouvoir
   partager un lien direct et être indexée par Google,
   ce que la popup de index.html ne permet pas.
   ════════════════════════════════════════════════ */
var SUPABASE_URL = 'https://bagucelglclcssoclyaw.supabase.co';
var SUPABASE_KEY = 'sb_publishable_AMjguQV7hN0iXFLhhUhIiw_kgsK9B3O';

function getParam(name){
  var m = new RegExp('[?&]'+name+'=([^&]*)').exec(location.search);
  return m ? decodeURIComponent(m[1].replace(/\+/g,' ')) : null;
}
function esc(s){
  return (s==null?'':String(s)).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function eur(n){
  if(n==null||n===''||isNaN(+n)) return null;
  return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:(+n)%1?2:0}).format(+n);
}
function priceLabel(r){
  if(r.qualites && r.qualites.length){
    var vals=r.qualites.map(function(q){return +q.prix;}).filter(function(n){return !isNaN(n);});
    if(!vals.length) return 'Sur devis';
    var min=Math.min.apply(null,vals);
    return (r.qualites.length>1?'à partir de ':'')+eur(min);
  }
  if(r.prix==null || r.prix==='' || isNaN(+r.prix) || String(r.prix).toLowerCase()==='devis') return 'Sur devis';
  return eur(r.prix);
}
function dureeLabel(r){
  if(r.qualites && r.qualites.length) return '';
  return r.duree || '';
}
function targetLabel(r){
  return r.appareil==='Mods' ? r.cible : r.appareil;
}
function normalize(s){
  return (s||'').toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,' ').trim();
}

/* ─── galerie photo : flèches ← → (navigation) + vignettes cliquables ─── */
var GALLERY = [];
var GAL_IDX = 0;
function galleryHtml(r){
  var imgs = (r.images && r.images.length) ? r.images
    : ((r.qualites && r.qualites[0] && r.qualites[0].image) ? [r.qualites[0].image] : []);
  GALLERY = imgs;
  GAL_IDX = 0;
  if(!imgs.length) return '';
  // Même disposition que la fiche article de la boutique : boîte carrée
  // (.article-media, assets/style.css), photo centrée en object-fit:contain,
  // flèches ‹ › qui n'apparaissent qu'au survol sur PC (masquées sur tactile,
  // où les vignettes en dessous servent de navigation).
  var html = '<div class="article-media">';
  html += '<img id="prestaMainImg" src="'+esc(imgs[0])+'" alt="'+esc(r.reparation||r.titre||'')+'">';
  if(imgs.length>1){
    html += '<button type="button" class="gal-nav gal-prev" onclick="prestaGalStep(-1)" aria-label="Photo précédente">‹</button>';
    html += '<button type="button" class="gal-nav gal-next" onclick="prestaGalStep(1)" aria-label="Photo suivante">›</button>';
  }
  html += '</div>';
  if(imgs.length>1){
    html += '<div class="rep-detail-thumbs">'+imgs.map(function(u,i){
      return '<img class="rep-detail-thumb'+(i===0?' is-on':'')+'" src="'+esc(u)+'" alt="" onclick="prestaGalShow('+i+')">';
    }).join('')+'</div>';
  }
  return html;
}
function prestaGalRender(){
  var main = document.getElementById('prestaMainImg');
  if(main) main.src = GALLERY[GAL_IDX];
  var wrap = document.querySelector('.rep-detail-thumbs');
  if(wrap) Array.prototype.forEach.call(wrap.querySelectorAll('.rep-detail-thumb'), function(t,i){
    t.classList.toggle('is-on', i===GAL_IDX);
  });
}
window.prestaGalShow = function(i){
  GAL_IDX = i;
  prestaGalRender();
};
window.prestaGalStep = function(delta){
  if(GALLERY.length < 2) return;
  GAL_IDX = (GAL_IDX + delta + GALLERY.length) % GALLERY.length;
  prestaGalRender();
};

/* ─── avis clients liés à cette prestation (même logique que index.html) ─── */
var AVIS = [];
function avisForReparation(r){
  var needle = normalize(r.reparation||r.titre||'');
  if(!needle) return [];
  return AVIS.filter(function(a){
    return normalize(a.texte_recherche||'').indexOf(needle)>-1;
  });
}
function starsHtml(avg){
  var full = Math.round(avg), s='';
  for(var i=1;i<=5;i++) s += '<span class="rep-star'+(i<=full?' on':'')+'">★</span>';
  return s;
}
function fr(iso){
  if(!iso) return '';
  var p=iso.split('-');
  return p.length===3 ? p[2]+'/'+p[1]+'/'+p[0] : iso;
}
function avisSectionHtml(r){
  var list = avisForReparation(r);
  if(!list.length) return '';
  var avg = list.reduce(function(t,a){return t+(+a.note||0);},0)/list.length;
  var h = '<div class="rep-detail-avis">';
  h += '<div class="rep-avis-moy">'+starsHtml(avg)+'<span class="rep-avis-moy-txt">'+avg.toFixed(1)+'/5 sur '+list.length+' avis</span></div>';
  h += list.map(function(a){
    var nom = [a.prenom, a.initiale?a.initiale+'.':''].filter(Boolean).join(' ')||'Client';
    var date = a.created_at ? fr(String(a.created_at).slice(0,10)) : '';
    return '<div class="rep-avis-row"><div class="rep-avis-head">'+starsHtml(+a.note||0)+'<span class="rep-avis-nom">'+esc(nom)+'</span>'+(date?'<span class="rep-avis-date">'+esc(date)+'</span>':'')+'</div>'+(a.commentaire?'<div class="rep-avis-txt">'+esc(a.commentaire)+'</div>':'')+'</div>';
  }).join('');
  h += '</div>';
  return h;
}

function titleLinesHtml(r){
  var nature = r.nature || '';
  var type = r.titre || r.type_rep || '';
  var modele = r.modele || '';
  if(!nature && !type && !modele){
    return '<div class="rep-detail-title-type">'+esc(r.reparation || r.titre || 'Réparation')+'</div>';
  }
  var html = '';
  if(nature) html += '<div class="rep-detail-title-nature">'+esc(nature)+'</div>';
  if(type) html += '<h1 class="rep-detail-title-type">'+esc(type)+'</h1>';
  if(modele) html += '<div class="rep-detail-title-model">'+esc(modele)+'</div>';
  return html;
}
function metaHtml(r){
  var segs = [targetLabel(r), r.categorie].filter(Boolean);
  if(!segs.length) return '';
  return '<div class="rep-detail-meta">'+segs.map(esc).join('<span class="sep"> · </span>')+'</div>';
}
function topSummaryHtml(r){
  var price = priceLabel(r), duree = dureeLabel(r);
  return '<div class="rep-detail-top"><div class="rep-detail-top-price">'+esc(price)+'</div>'+(duree?'<div class="rep-detail-top-duree">'+esc(duree)+'</div>':'')+'</div>';
}

function setMeta(name, content){
  var el = document.querySelector('meta[name="'+name+'"]');
  if(!el){ el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}
function setCanonical(href){
  var el = document.querySelector('link[rel="canonical"]');
  if(!el){ el = document.createElement('link'); el.setAttribute('rel','canonical'); document.head.appendChild(el); }
  el.setAttribute('href', href);
}
function setJsonLd(r, titre, desc){
  var script = document.createElement('script');
  script.type = 'application/ld+json';
  var data = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: titre,
    description: desc,
    areaServed: 'Nantes',
    provider: { '@type': 'LocalBusiness', name: 'Seconde Vie', address: { '@type': 'PostalAddress', addressLocality: 'Nantes', addressCountry: 'FR' } }
  };
  if(r.prix!=null && !isNaN(+r.prix)){
    data.offers = { '@type': 'Offer', price: String(+r.prix), priceCurrency: 'EUR' };
  } else if(r.qualites && r.qualites.length){
    var vals=r.qualites.map(function(q){return +q.prix;}).filter(function(n){return !isNaN(n);});
    if(vals.length) data.offers = { '@type': 'Offer', price: String(Math.min.apply(null,vals)), priceCurrency: 'EUR' };
  }
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

function renderNotFound(){
  document.title = 'Réparation introuvable — Seconde Vie';
  var root = document.getElementById('prestaRoot');
  root.innerHTML = '<a class="presta-back" href="index.html">← Toutes nos réparations</a>'
    + '<div class="presta-notfound"><div style="font-size:2.4rem">🌿</div><p>Cette réparation n\'existe pas ou n\'est plus disponible.</p>'
    + '<a class="btn" href="index.html">Voir toutes nos réparations</a></div>';
  if(window.hideSkeleton) window.hideSkeleton();
}

function render(r){
  var titre = [r.nature, r.titre||r.type_rep].filter(Boolean).join(' ') || (r.reparation || 'Réparation');
  var titreComplet = [titre, r.modele].filter(Boolean).join(' ');
  document.title = titreComplet + ' — Seconde Vie Nantes';
  var prix = priceLabel(r);
  var desc = 'Réparation '+titreComplet+' à Nantes : '+prix+(dureeLabel(r)?', '+dureeLabel(r):'')+'. Devis et prise de rendez-vous en ligne avec Seconde Vie.';
  setMeta('description', desc);
  setCanonical(location.origin + location.pathname + '?r=' + encodeURIComponent(r.slug || ''));
  setJsonLd(r, titreComplet, desc);

  var media = galleryHtml(r);
  var info = titleLinesHtml(r) + metaHtml(r);
  if(r.qualites && r.qualites.length){
    info += r.qualites.map(function(q){
      return '<div class="rep-detail-row"><div class="rep-detail-qual">'+esc(q.label||'')+(q.duree?' · '+esc(q.duree):'')+'</div><div class="rep-detail-price">'+esc(eur(q.prix)||'Sur devis')+'</div></div>';
    }).join('');
  } else {
    info += topSummaryHtml(r);
  }
  // Mène au formulaire de demande de réparation (diagnostic.html), avec
  // cette prestation déjà présélectionnée (?p=<id> du catalogue) : le
  // formulaire saute alors les étapes appareil/souci (déjà connues) et
  // prend en compte précisément la réparation affichée ici.
  info += '<div class="presta-rdv">'
    + '<div class="presta-rdv-title">Prendre rendez-vous</div>'
    + '<p class="presta-rdv-txt">Créez votre compte en 2 minutes, nous vous recontactons pour confirmer le prix et le délai.</p>'
    + '<a class="btn" href="diagnostic.html?p='+encodeURIComponent(r.id)+'">Être recontacté</a>'
    + '<a class="presta-rdv-tel" href="tel:0666960291">06 66 96 02 91</a>'
    + '</div>';

  var body = '<a class="presta-back" href="index.html">← Toutes nos réparations</a>';
  body += '<div class="presta-grid'+(media?'':' no-media')+'">';
  if(media) body += '<div class="presta-media">'+media+'</div>';
  body += '<div class="presta-info">'+info+'</div>';
  body += '</div>';
  body += avisSectionHtml(r);
  document.getElementById('prestaRoot').innerHTML = body;
  if(window.hideSkeleton) window.hideSkeleton();
}

function start(){
  var slug = getParam('r');
  if(!slug){ renderNotFound(); return; }
  fetch(SUPABASE_URL+'/rest/v1/catalogue?select=id,appareil,cible,categorie,modele,reparation,prix,duree,type_rep,nature,titre,qualites,images,slug&slug=eq.'+encodeURIComponent(slug),
    {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}})
    .then(function(res){return res.ok?res.json():Promise.reject(new Error('http '+res.status));})
    .then(function(rows){
      if(!rows || !rows.length){ renderNotFound(); return; }
      render(rows[0]);
    })
    .catch(function(){ renderNotFound(); });

  fetch(SUPABASE_URL+'/rest/v1/avis_publics?select=*', {headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}})
    .then(function(r){return r.ok?r.json():[];})
    .then(function(rows){ AVIS = rows||[]; })
    .catch(function(){});
}
start();
