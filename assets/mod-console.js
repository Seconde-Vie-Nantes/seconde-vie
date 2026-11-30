/* ─────────────────────────────────────────────
   Mod Console — repris fidèlement du fichier v96
   Catégorie → sous-catégorie → modèle → fiche (avertissement + checker + carte)
   Données : MOD_SUBS, MOD_MODELS, MOD_INFO, MOD_NAMES (pages-data.js)
   ───────────────────────────────────────────── */
(function(){
  if(typeof MOD_SUBS==='undefined'){return;}
  var modCat='nintendo';
  function el(id){return document.getElementById(id);}
  function show(which){
    el('modCat').style.display=(which==='cat')?'':'none';
    el('modGrid').style.display=(which==='grid')?'':'none';
    el('modModel').style.display=(which==='model')?'':'none';
    window.scrollTo({top:0,behavior:'smooth'});
  }

  window.modSubs=function(cat){
    modCat=cat;
    var subs=MOD_SUBS[cat];if(!subs)return;
    el('modGridTitle').textContent=MOD_NAMES[cat];
    el('modGridBack').onclick=function(){show('cat');};
    var grid=el('modGridCards');grid.innerHTML='';
    grid.style.gridTemplateColumns=subs.length<=2?'repeat(2,1fr)':subs.length===3?'repeat(3,1fr)':'repeat(4,1fr)';
    grid.style.maxWidth=subs.length<=2?'500px':subs.length===3?'720px':'960px';
    subs.forEach(function(s){
      var c=document.createElement('div');c.className='ccard';
      c.innerHTML='<span class="ccard-icon">'+s[0]+'</span><span class="ccard-label">'+s[1]+'</span>';
      c.onclick=function(){modModels(cat,s[2],s[1]);};
      grid.appendChild(c);
    });
    show('grid');
  };

  function modModels(cat,subId,subLabel){
    var models=MOD_MODELS[subId]||[];
    el('modGridTitle').textContent=MOD_NAMES[cat]+' — '+subLabel;
    el('modGridBack').onclick=function(){window.modSubs(cat);};
    var grid=el('modGridCards');grid.innerHTML='';
    grid.style.gridTemplateColumns='repeat(auto-fill,minmax(160px,1fr))';
    grid.style.maxWidth='960px';
    models.forEach(function(model){
      var ico='🎮';
      if(model.indexOf('Game Boy')!==-1)ico='🟩';
      else if(model.indexOf('Switch')!==-1)ico='🔴';
      else if(model.indexOf('DS')!==-1)ico='📺';
      else if(model.indexOf('Xbox')!==-1)ico='🟢';
      else if(model.indexOf('Wonder')!==-1||model.indexOf('Neo')!==-1)ico='🕹';
      var c=document.createElement('div');c.className='ccard';
      c.innerHTML='<span class="ccard-icon">'+ico+'</span><span class="ccard-label" style="font-size:.88rem">'+model+'</span>';
      c.onclick=function(){openModModel(cat,model);};
      grid.appendChild(c);
    });
    show('grid');
  }

  function openModModel(cat,model){
    var info=MOD_INFO[model]||['Modification disponible','Nous contacter'];
    el('modModelBrand').textContent=MOD_NAMES[cat];
    el('modModelTitle').textContent=model;
    el('modModelBack').onclick=function(){show('grid');};
    var c=el('modModelContent');c.innerHTML='';
    var isSw=info.indexOf('sw')!==-1;
    var isV1=info.indexOf('v1')!==-1;
    var notice=document.createElement('div');notice.className='piracy';
    notice.innerHTML='<strong>⚠️ Important</strong>Seconde Vie ne tolère pas le piratage. Aucune aide ou information ne sera apportée concernant le piratage de jeux vidéo. Vous devez posséder les originaux de vos jeux.'+(isSw?'<br><br>Les modifications de Nintendo Switch sont destinées à la réparation grâce au lancement de programmes comme Hekate, Tegra Explorer, etc.':'');
    c.appendChild(notice);
    if(isV1){var ch=document.createElement('a');ch.href='https://homebrewfrance.fr/checker/switch';ch.target='_blank';ch.rel='noopener';ch.className='mod-big-checker';ch.textContent='🔍 Vérifier si ma Switch est patchée';c.appendChild(ch);}
    var card=document.createElement('div');card.className='mod-card';
    card.innerHTML='<div class="mod-card-t">'+model+'</div><div class="mod-card-d">'+info[0]+'</div><div class="mod-card-p">'+info[1]+'</div>';
    c.appendChild(card);
    show('model');
  }

  show('cat');
})();
