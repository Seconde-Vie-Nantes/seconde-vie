/* ════════════════════════════════════════════════
   SECONDE VIE — Panier & Favoris (partagé boutique / article)
   Stockage local uniquement : pas de paiement en ligne, juste une
   liste que le client peut envoyer/montrer en boutique.
   ════════════════════════════════════════════════ */

function _cartRead(){try{return JSON.parse(localStorage.getItem('sv_cart')||'[]');}catch(e){return [];}}
function _cartWrite(c){try{localStorage.setItem('sv_cart',JSON.stringify(c));}catch(e){}}
function _favsRead(){try{return JSON.parse(localStorage.getItem('sv_favs')||'[]');}catch(e){return [];}}
function _favsWrite(f){try{localStorage.setItem('sv_favs',JSON.stringify(f));}catch(e){}}

function cartCount(){return _cartRead().reduce(function(n,it){return n+(it.qty||1);},0);}
function cartHas(id){return _cartRead().some(function(it){return it.id===id;});}
function cartAdd(item){
  var c=_cartRead(),found=null;
  for(var i=0;i<c.length;i++)if(c[i].id===item.id){found=c[i];break;}
  if(found)found.qty=(found.qty||1)+1;
  else c.push({id:item.id,title:item.title,price:item.price,qty:1});
  _cartWrite(c);updateShopBadges();
}
function cartRemove(id){_cartWrite(_cartRead().filter(function(it){return it.id!==id;}));updateShopBadges();renderCartPanel();}
function cartSetQty(id,qty){
  var c=_cartRead();
  for(var i=0;i<c.length;i++)if(c[i].id===id){c[i].qty=Math.max(1,qty|0);break;}
  _cartWrite(c);updateShopBadges();renderCartPanel();
}
function cartClear(){_cartWrite([]);updateShopBadges();renderCartPanel();}

function favIds(){return _favsRead();}
function favHas(id){return _favsRead().indexOf(id)>=0;}
function favToggle(id){
  var f=_favsRead(),i=f.indexOf(id);
  if(i>=0)f.splice(i,1);else f.push(id);
  _favsWrite(f);updateShopBadges();
  var hearts=document.querySelectorAll('.fav-btn[data-id="'+id+'"]');
  hearts.forEach(function(h){
    h.classList.toggle('is-on',favHas(id));
    h.classList.remove('fav-pop');void h.offsetWidth;h.classList.add('fav-pop');
  });
  if(typeof renderFavPanel==='function')renderFavPanel();
  if(typeof render==='function'&&typeof filter!=='undefined'&&filter==='favoris')render();
}

function updateShopBadges(){
  var cc=cartCount(),fc=favIds().length;
  document.querySelectorAll('.cart-count').forEach(function(el){el.textContent=cc;el.style.display=cc?'':'none';});
  document.querySelectorAll('.fav-count').forEach(function(el){el.textContent=fc;el.style.display=fc?'':'none';});
}

function escapeHtmlShared(s){return (s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

function renderCartPanel(){
  var box=document.getElementById('cartItems');if(!box)return;
  var c=_cartRead();
  if(!c.length){box.innerHTML='<p class="empty-mini">Ton panier est vide.</p>';}
  else{
    var h='',total=0;
    c.forEach(function(it){
      var p=(it.price||0)*it.qty;total+=p;
      h+='<div class="cart-row">'+
        '<div class="cart-row-info"><strong>'+escapeHtmlShared(it.title)+'</strong>'+
        (it.price?'<span class="cart-row-price">'+it.price+' € × '+it.qty+'</span>':'<span class="cart-row-price">Prix à confirmer en boutique</span>')+
        '</div>'+
        '<div class="cart-row-actions">'+
          '<button class="iconbtn" onclick="cartSetQty(\''+it.id+'\','+(it.qty-1)+')">−</button>'+
          '<span class="cart-qty">'+it.qty+'</span>'+
          '<button class="iconbtn" onclick="cartSetQty(\''+it.id+'\','+(it.qty+1)+')">+</button>'+
          '<button class="iconbtn" title="Retirer" onclick="cartRemove(\''+it.id+'\')">🗑</button>'+
        '</div></div>';
    });
    h+='<div class="cart-total">Total estimé <strong>'+total+' €</strong></div>';
    box.innerHTML=h;
  }
}
function renderFavPanel(){
  var box=document.getElementById('favItems');if(!box)return;
  var ids=favIds();
  if(!ids.length){box.innerHTML='<p class="empty-mini">Aucun favori pour le moment.</p>';return;}
  box.innerHTML='<p class="empty-mini">Retrouve tes favoris directement sur les articles (♥).</p>';
}
function openCart(){renderCartPanel();openOverlay('cartOverlay');}
function openFavs(){renderFavPanel();openOverlay('favOverlay');}

function openOverlay(id){var el=document.getElementById(id);if(el)el.classList.add('open');}
function closeOverlay(id){var el=document.getElementById(id);if(el)el.classList.remove('open');}
document.addEventListener('click',function(e){if(e.target.classList&&e.target.classList.contains('overlay'))e.target.classList.remove('open');});
document.addEventListener('DOMContentLoaded',updateShopBadges);
