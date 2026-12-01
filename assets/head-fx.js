/* ════════════════════════════════════════════════
   Effets de la barre du haut, partagés boutique/article :
   - repositionne la barre de recherche entre le logo et les boutons
   - applique le liquid glass sur la barre du haut et la barre de catégories
   ════════════════════════════════════════════════ */
(function(){
  var GAP = 20; // breathing room from logo / nav
  function syncSearchPos(){
    var inEl = document.querySelector('.site-head-in');
    var search = document.querySelector('.search');
    var brand = document.querySelector('.brand');
    var actions = document.querySelector('.head-actions');
    if(!inEl || !search || !brand || !actions) return;
    var hostRect = inEl.getBoundingClientRect();
    var brandRect = brand.getBoundingClientRect();
    var actionsRect = actions.getBoundingClientRect();
    var minLeft = (brandRect.right - hostRect.left) + GAP;
    var maxRight = (actionsRect.left - hostRect.left) - GAP;
    var available = maxRight - minLeft;
    if(available < 80){ search.style.display = 'none'; return; }
    search.style.display = '';
    var searchW = Math.max(80, Math.min(440, available));
    var idealLeft = (hostRect.width - searchW) / 2;
    var maxLeft = maxRight - searchW;
    var left = Math.min(Math.max(idealLeft, minLeft), maxLeft);
    inEl.style.setProperty('--search-left', left + 'px');
    inEl.style.setProperty('--search-w', searchW + 'px');
  }
  syncSearchPos();
  window.addEventListener('resize', syncSearchPos);
  window.addEventListener('load', syncSearchPos);
})();
(function(){
  function glassify(sel, opts){
    var el = document.querySelector(sel);
    if(!el || typeof liquidGlass !== 'function' || el.dataset.lgApplied) return;
    el.dataset.lgApplied = '1';
    liquidGlass(el, opts);
  }
  function applyGlass(){
    // fallbackBlur : flou appliqué sur Firefox/Safari/mobile (pas de refraction SVG là-bas,
    // donc on garde un flou "givré" proche de celui du CSS de base, sinon la barre paraît nue)
    glassify('.site-head', { scale:-65, chroma:4, border:0.1, mapBlur:14, blur:4, saturate:1.1, radius:0, fallbackBlur:10 });
    glassify('.catbar', { scale:-65, chroma:4, border:0.1, mapBlur:14, blur:3, saturate:1.2, radius:0, fallbackBlur:20 });
  }
  if(document.readyState === 'complete'){ applyGlass(); }
  else { window.addEventListener('load', applyGlass); }
})();
