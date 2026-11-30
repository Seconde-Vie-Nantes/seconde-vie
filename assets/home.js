/* ─────────────────────────────────────────────
   Accueil + gestionnaire partagé
   - Mode admin (toggle)
   - Délais & images par prestation (édités depuis l'accueil)
   - Gestionnaire « Gérer » : délais en haut + tableau modèles/prix
   ───────────────────────────────────────────── */
(function(){
  if(typeof REP_DELAYS==='undefined'){window.REP_DELAYS={};}
  if(typeof REP_IMAGES==='undefined'){window.REP_IMAGES={};}
  try{var ov=localStorage.getItem('sv_rep_delays');if(ov){var o=JSON.parse(ov);for(var k in o)REP_DELAYS[k]=o[k];}}catch(e){}
  try{var oi=localStorage.getItem('sv_rep_images');if(oi){var o2=JSON.parse(oi);for(var k2 in o2)REP_IMAGES[k2]=o2[k2];}}catch(e){}
  if(typeof REP_BRAND_ORDER==='undefined')window.REP_BRAND_ORDER={};
  try{var ob=localStorage.getItem('sv_rep_brand_order');if(ob){var o3=JSON.parse(ob);for(var k3 in o3)REP_BRAND_ORDER[k3]=o3[k3];}}catch(e){}

  var admin=false;try{admin=localStorage.getItem('sv_admin')==='1';}catch(e){}
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  /* ---- admin toggle (accueil) ---- */
  window.homeToggleAdmin=function(){
    admin=!admin;try{localStorage.setItem('sv_admin',admin?'1':'0');}catch(e){}
    var b=el('homeAdminBtn');if(b){b.classList.toggle('is-on',admin);b.textContent=admin?'⚙ Admin ✓':'⚙ Admin';}
    ['homeDelaysBtn','homeSaveBtn'].forEach(function(id){var e=el(id);if(e)e.style.display=admin?'':'none';});
  };

  function allServiceNames(){
    var names=[],seen={};
    function add(arr){(arr||[]).forEach(function(n){if(!seen[n]){seen[n]=1;names.push(n);}});}
    if(typeof REP_DEFAULT_SERVICES!=='undefined'){add(REP_DEFAULT_SERVICES.phone);add(REP_DEFAULT_SERVICES.tablet);add(REP_DEFAULT_SERVICES.gaming);add(REP_DEFAULT_SERVICES.pc);}
    for(var k in REP_DELAYS){if(!seen[k]){seen[k]=1;names.push(k);}}
    return names;
  }

  /* ════ Panneau « Délais & images » (accueil) ════ */
  window.homeOpenDelays=function(){
    var names=allServiceNames();
    var rows=names.map(function(n){
      var d=REP_DELAYS[n]||(typeof REP_DEFAULT_DELAY!=='undefined'?REP_DEFAULT_DELAY:'2h');
      var img=REP_IMAGES[n]||'';
      var emo=(typeof REP_EMOJI!=='undefined'&&REP_EMOJI[n])?REP_EMOJI[n]:'🔧';
      return '<div class="delay-row">'+
        '<span class="delay-visual">'+(img?'<img src="'+esc(img)+'" alt="">':emo)+'</span>'+
        '<span class="delay-name">'+esc(n)+'</span>'+
        '<input class="delay-input" data-svc="'+esc(n)+'" value="'+esc(d)+'" placeholder="2h" title="Délai">'+
        '<input class="delay-img" data-svc="'+esc(n)+'" value="'+esc(img)+'" placeholder="URL image (optionnel)" title="Image">'+
      '</div>';
    }).join('');
    el('homeDelaysModal').innerHTML=
      '<div class="modal-head"><h2>⏱ Délais &amp; 🖼 images des réparations</h2><button class="x" onclick="homeCloseDelays()">✕</button></div>'+
      '<p style="font-size:.84rem;color:var(--faint);margin-bottom:1rem">Pour chaque type de réparation : le délai affiché et une image illustrative (sinon emoji). S\'applique à tous les modèles.</p>'+
      '<div class="delay-list">'+rows+'</div>'+
      '<div style="display:flex;gap:.6rem;margin-top:1.2rem"><button class="cbtn cbtn-p" onclick="homeSaveDelays()">Appliquer</button><button class="cbtn cbtn-m" onclick="homeCloseDelays()">Fermer</button></div>'+
      '<p style="font-size:.8rem;color:var(--faint);margin-top:.8rem">Cliquez ensuite « 💾 Enregistrer » pour générer le fichier à publier.</p>';
    el('homeDelaysOverlay').classList.add('open');
  };
  window.homeCloseDelays=function(){el('homeDelaysOverlay').classList.remove('open');};
  window.homeSaveDelays=function(){
    var ds=el('homeDelaysModal').querySelectorAll('.delay-input');
    for(var i=0;i<ds.length;i++){REP_DELAYS[ds[i].getAttribute('data-svc')]=ds[i].value.trim()||'2h';}
    var ims=el('homeDelaysModal').querySelectorAll('.delay-img');
    for(var j=0;j<ims.length;j++){REP_IMAGES[ims[j].getAttribute('data-svc')]=ims[j].value.trim();}
    try{localStorage.setItem('sv_rep_delays',JSON.stringify(REP_DELAYS));localStorage.setItem('sv_rep_images',JSON.stringify(REP_IMAGES));}catch(e){}
    homeCloseDelays();
    if(window.repSaveFile){window.repSaveFile();}
    else{alert('Appliqué.');}
  };

  /* ════ GESTIONNAIRE « Gérer » : tableau (utilisé sur la page réparation) ════ */
  window.REP_MANAGER={open:function(cat){openManager(cat);}};
  var mgrCat='phone';
  function repairsRef(){return (window.REP_SHARED&&window.REP_SHARED.repairs)||[];}
  function saveRef(){if(window.REP_SHARED&&window.REP_SHARED.savePreview)window.REP_SHARED.savePreview();}

  function colsFor(cat){
    // liste des prestations de la catégorie (depuis REP_DEFAULT_SERVICES) + colonnes prix
    var svcs=(typeof REP_DEFAULT_SERVICES!=='undefined'&&REP_DEFAULT_SERVICES[cat])?REP_DEFAULT_SERVICES[cat]:[];
    var cols=[];
    svcs.forEach(function(sn){
      if(/écran|ecran/i.test(sn)&&!/recollage/i.test(sn)){(REP_SCREEN_QUALS||[]).forEach(function(q){cols.push({svc:sn,key:q,label:sn+' · '+q});});}
      else if(/remplacement joystick/i.test(sn)){(typeof REP_JOYSTICK_OPTS!=='undefined'?REP_JOYSTICK_OPTS:['Original','Hall effect']).forEach(function(q){cols.push({svc:sn,key:q,label:sn+' · '+q});});}
      else if(/^connecteur de charge$/i.test(sn)){(REP_CONNECTOR_OPTS||['Nettoyage','Remplacement']).forEach(function(q){cols.push({svc:sn,key:q,label:sn+' · '+q});});}
      else{cols.push({svc:sn,key:'prix',label:sn});}
    });
    return cols;
  }
  function findSvc(model,svcName){for(var i=0;i<model.services.length;i++)if(model.services[i].name===svcName)return model.services[i];return null;}

  function openManager(cat){
    mgrCat=cat||'phone';
    renderManager();
    el('repManagerOverlay').classList.add('open');
  }
  window.repCloseManager=function(){el('repManagerOverlay').classList.remove('open');if(window.location.reload){/* re-render via repToggleAdmin path */}};
  window.repManagerCat=function(cat){mgrCat=cat;mgrBrand='';renderManager();};
  window.repManagerBrand=function(b){mgrBrand=b;renderManager();};
  var mgrBrand='';

  function brandsOrdered(cat){
    var models=repairsRef().filter(function(m){return m.cat===cat;});
    var brands=[];models.forEach(function(m){if(m.brand&&brands.indexOf(m.brand)<0)brands.push(m.brand);});
    var ord=(typeof REP_BRAND_ORDER!=='undefined'&&REP_BRAND_ORDER[cat])?REP_BRAND_ORDER[cat]:[];
    brands.sort(function(a,b){
      var ia=ord.indexOf(a),ib=ord.indexOf(b);
      if(ia<0)ia=999;if(ib<0)ib=999;
      if(ia!==ib)return ia-ib;
      return a.localeCompare(b);
    });
    return brands;
  }

  function renderManager(){
    var modal=el('repManagerModal');
    var cats=(typeof REP_CATEGORIES!=='undefined')?REP_CATEGORIES:[['phone','📱','Téléphone']];
    // 1. Onglets appareils (une ligne)
    var catTabs=cats.map(function(c){return '<button class="mgr-tab'+(mgrCat===c[0]?' on':'')+'" onclick="repManagerCat(\''+c[0]+'\')">'+c[1]+' '+esc(c[2])+'</button>';}).join('');
    // marques
    var brands=brandsOrdered(mgrCat);
    if(!mgrBrand||brands.indexOf(mgrBrand)<0)mgrBrand=brands.length?brands[0]:'';
    var brandList=brands.map(function(b){
      return '<li class="mgr-litem'+(mgrBrand===b?' on':'')+'" data-brand="'+esc(b).replace(/"/g,'&quot;')+'">'+
        '<span class="mgr-grip mgr-bgrip" draggable="true" data-brand="'+esc(b).replace(/"/g,'&quot;')+'" title="Glisser pour réordonner">⠿</span>'+
        '<button class="mgr-blink" onclick="repManagerBrand(\''+esc(b).replace(/'/g,"\\'")+'\')">'+esc(b)+'</button>'+
      '</li>';
    }).join('');
    // 2. Liste des modèles de la marque (réordonnable)
    var modelsList=repairsRef().filter(function(m){return m.cat===mgrCat&&(!mgrBrand||m.brand===mgrBrand);});
    modelsList.sort(function(a,b){return (a.order||0)-(b.order||0);});
    var modelListItems=modelsList.map(function(m){
      return '<li class="mgr-litem" data-id="'+m.id+'">'+
        '<span class="mgr-grip" draggable="true" data-id="'+m.id+'" title="Glisser pour réordonner">⠿</span>'+
        '<input class="mgr-cell mgr-name" data-id="'+m.id+'" value="'+esc(m.name||'')+'">'+
        '<button class="mgr-x" onclick="repMgrDelete(\''+m.id+'\')" title="Supprimer">✕</button>'+
      '</li>';
    }).join('');
    // 3. Prestations + temps (liste)
    var names=(typeof REP_DEFAULT_SERVICES!=='undefined'&&REP_DEFAULT_SERVICES[mgrCat])?REP_DEFAULT_SERVICES[mgrCat]:[];
    var delayRows=names.map(function(n){
      var d=REP_DELAYS[n]||'2h';
      return '<li class="mgr-litem"><span class="mgr-name">'+esc(n)+'</span><input class="mgr-delay" data-svc="'+esc(n)+'" value="'+esc(d)+'" placeholder="2h"><button class="mgr-x" onclick="repMgrRemoveService(\''+esc(n).replace(/'/g,"\\'")+'\')" title="Retirer">✕</button></li>';
    }).join('');
    // 4. Tableau modèles × prestations
    var cols=colsFor(mgrCat);
    var thead='<tr><th>Modèle</th>'+cols.map(function(c){return '<th>'+esc(c.label)+'</th>';}).join('')+'</tr>';
    var tbody=modelsList.map(function(m){
      var cells='<td class="mgr-tname">'+esc(m.name)+'</td>';
      cols.forEach(function(c){
        var svc=findSvc(m,c.svc);var val=(svc&&svc.prices&&svc.prices[c.key]!=null)?svc.prices[c.key]:'';
        cells+='<td><input class="mgr-price" type="number" min="0" data-id="'+m.id+'" data-svc="'+esc(c.svc)+'" data-key="'+esc(c.key)+'" value="'+esc(val)+'" style="width:60px"></td>';
      });
      return '<tr>'+cells+'</tr>';
    }).join('');

    modal.innerHTML=
      '<div class="modal-head"><h2>Gérer les réparations</h2><button class="x" onclick="repCloseManager()">✕</button></div>'+
      // 1. onglets appareils
      '<div class="mgr-tabs">'+catTabs+'</div>'+
      // marques (sélection + ordre)
      '<section class="mgr-sec"><h3>Marques <small>(glisser pour l\'ordre)</small></h3><ul class="mgr-list mgr-list-h" id="mgrBrandList">'+(brandList||'<li class="mgr-litem">—</li>')+'</ul></section>'+
      // 2. liste des modèles
      '<section class="mgr-sec"><div class="mgr-sec-head"><h3>Modèles — '+esc(mgrBrand||'')+' <small>(glisser pour l\'ordre)</small></h3><button class="mgr-add" onclick="repMgrAddModel()">+ modèle</button></div><ul class="mgr-list" id="mgrModelList">'+(modelListItems||'<li class="mgr-litem">Aucun modèle.</li>')+'</ul></section>'+
      // 3. prestations + temps
      '<section class="mgr-sec"><div class="mgr-sec-head"><h3>Prestations &amp; temps</h3><button class="mgr-add" onclick="repMgrAddColumn()">+ prestation</button></div><ul class="mgr-list">'+(delayRows||'<li class="mgr-litem">—</li>')+'</ul></section>'+
      // 4. tableau prix
      '<section class="mgr-sec"><h3>Prix par modèle <small>(vide ou 0 = masqué)</small></h3><div class="mgr-table-wrap"><table class="mgr-table"><thead>'+thead+'</thead><tbody>'+(tbody||'<tr><td colspan="30">Aucun modèle.</td></tr>')+'</tbody></table></div></section>'+
      '<div class="mgr-actions"><button class="mgr-apply" onclick="repMgrApply()">Appliquer &amp; télécharger</button><button class="mgr-close" onclick="repCloseManager()">Fermer</button></div>'+
      '<p class="mgr-note">« Appliquer &amp; télécharger » enregistre et télécharge repairs-data.js à remettre dans assets/.</p>';
    enableMgrDrag();
  }

  function enableMgrDrag(){
    var modal=el('repManagerModal');if(!modal)return;
    // Modèles
    setupListDrag(el('mgrModelList'),'data-id',function(orderedIds){
      var rep=repairsRef();
      orderedIds.forEach(function(id,idx){for(var k=0;k<rep.length;k++){if(rep[k].id===id){rep[k].order=idx+1;break;}}});
      saveRef();renderManager();
    });
    // Marques
    setupListDrag(el('mgrBrandList'),'data-brand',function(orderedBrands){
      if(typeof REP_BRAND_ORDER==='undefined')window.REP_BRAND_ORDER={};
      REP_BRAND_ORDER[mgrCat]=orderedBrands;
      try{localStorage.setItem('sv_rep_brand_order',JSON.stringify(REP_BRAND_ORDER));}catch(e){}
      saveRef();renderManager();
    });
  }
  function setupListDrag(listEl,attr,onDrop){
    if(!listEl)return;
    var dragKey=null;
    var items=listEl.querySelectorAll('.mgr-litem');
    var grips=listEl.querySelectorAll('.mgr-grip');
    for(var i=0;i<grips.length;i++){(function(grip){
      var li=grip.closest?grip.closest('.mgr-litem'):grip.parentNode;
      grip.addEventListener('dragstart',function(e){dragKey=grip.getAttribute(attr);if(li)li.style.opacity='.4';try{e.dataTransfer.effectAllowed='move';}catch(_){}});
      grip.addEventListener('dragend',function(){if(li)li.style.opacity='';commit();});
    })(grips[i]);}
    for(var j=0;j<items.length;j++){(function(it){
      it.addEventListener('dragover',function(e){
        e.preventDefault();if(dragKey==null)return;
        var dr=listEl.querySelector('.mgr-litem['+attr+'="'+cssEsc(dragKey)+'"]');
        if(!dr||dr===it)return;
        var rect=it.getBoundingClientRect();var after=(e.clientY-rect.top)/(rect.bottom-rect.top)>0.5;
        listEl.insertBefore(dr,after?it.nextSibling:it);
      });
    })(items[j]);}
    function commit(){
      var keys=[];var lis=listEl.querySelectorAll('.mgr-litem');
      for(var k=0;k<lis.length;k++){var v=lis[k].getAttribute(attr);if(v)keys.push(v);}
      if(keys.length)onDrop(keys);
    }
  }
  function cssEsc(s){return String(s).replace(/"/g,'\\"');}

  // Ajouter une nouvelle réparation (colonne) à toute la catégorie courante
  window.repMgrRemoveService=function(name){
    if(!confirm('Retirer la prestation « '+name+' » de toute la catégorie '+mgrCat+' ?'))return;
    if(REP_DEFAULT_SERVICES[mgrCat])REP_DEFAULT_SERVICES[mgrCat]=REP_DEFAULT_SERVICES[mgrCat].filter(function(n){return n!==name;});
    repairsRef().forEach(function(m){if(m.cat===mgrCat)m.services=m.services.filter(function(s){return s.name!==name;});});
    saveRef();renderManager();
  };
  window.repMgrAddColumn=function(){
    var name=prompt('Nom de la nouvelle réparation (colonne) :');if(!name)return;
    name=name.trim();if(!name)return;
    // ajouter aux prestations par défaut de la catégorie
    if(!REP_DEFAULT_SERVICES[mgrCat])REP_DEFAULT_SERVICES[mgrCat]=[];
    if(REP_DEFAULT_SERVICES[mgrCat].indexOf(name)<0)REP_DEFAULT_SERVICES[mgrCat].push(name);
    if(!REP_DELAYS[name])REP_DELAYS[name]='2h';
    // ajouter la prestation à chaque modèle de la catégorie qui ne l'a pas
    repairsRef().forEach(function(m){
      if(m.cat!==mgrCat)return;
      if(m.services.some(function(s){return s.name===name;}))return;
      var svc;
      if(/^écran$|^ecran$/i.test(name)){var p={};(REP_SCREEN_QUALS||[]).forEach(function(q){p[q]=0;});svc={name:name,kind:'screen',prices:p};}
      else if(/remplacement joystick/i.test(name)){var pj={};(typeof REP_JOYSTICK_OPTS!=='undefined'?REP_JOYSTICK_OPTS:['Original','Hall effect']).forEach(function(q){pj[q]=0;});svc={name:name,kind:'joystick',prices:pj};}
      else if(/^connecteur de charge$/i.test(name))svc={name:name,kind:'connector',prices:{'Nettoyage':0,'Remplacement':0}};
      else svc={name:name,kind:'single',prices:{prix:0}};
      m.services.push(svc);
    });
    saveRef();renderManager();
  };

  window.repMgrApply=function(){
    var modal=el('repManagerModal');
    // délais
    var ds=modal.querySelectorAll('.mgr-delay');for(var i=0;i<ds.length;i++){REP_DELAYS[ds[i].getAttribute('data-svc')]=ds[i].value.trim()||'2h';}
    try{localStorage.setItem('sv_rep_delays',JSON.stringify(REP_DELAYS));}catch(e){}
    // champs modèle (année/marque/nom)
    var rep=repairsRef();
    function model(id){for(var i=0;i<rep.length;i++)if(rep[i].id===id)return rep[i];return null;}
    ['mgr-brand','mgr-name'].forEach(function(cls){
      var inp=modal.querySelectorAll('.'+cls);
      for(var j=0;j<inp.length;j++){var m=model(inp[j].getAttribute('data-id'));if(!m)continue;var v=inp[j].value.trim();if(cls==='mgr-brand')m.brand=v;else m.name=v;}
    });
    // prix
    var ps=modal.querySelectorAll('.mgr-price');
    for(var k=0;k<ps.length;k++){
      var id=ps[k].getAttribute('data-id'),svcName=ps[k].getAttribute('data-svc'),key=ps[k].getAttribute('data-key');
      var m=model(id);if(!m)continue;var svc=findSvc(m,svcName);if(!svc)continue;
      var raw=ps[k].value.trim();var val=raw===''?0:(parseFloat(raw)||0);
      svc.prices[key]=val;
    }
    saveRef();
    renderManager();
    // télécharger directement le fichier, comme le bouton Enregistrer
    if(window.repSaveFile){window.repSaveFile();}
    else{alert('Changements appliqués.');}
  };
  window.repMgrDelete=function(id){if(!confirm('Supprimer ce modèle ?'))return;var rep=repairsRef();if(window.REP_SHARED)window.REP_SHARED.repairs=rep.filter(function(m){return m.id!==id;});saveRef();renderManager();};
  window.repMgrAddModel=function(){
    var name=prompt('Nom du modèle :');if(!name)return;
    var brand=prompt('Marque :',mgrBrand||'')||mgrBrand||'';
    // ordre = max+1 pour cette catégorie+marque
    var maxOrder=0;repairsRef().forEach(function(m){if(m.cat===mgrCat&&m.brand===brand&&(m.order||0)>maxOrder)maxOrder=m.order;});
    var svcNames=(REP_DEFAULT_SERVICES[mgrCat]||[]);
    var services=svcNames.map(function(sn){
      if(/écran|ecran/i.test(sn)&&!/recollage/i.test(sn)){var p={};(REP_SCREEN_QUALS||[]).forEach(function(q){p[q]=0;});return {name:sn,kind:'screen',prices:p};}
      if(/remplacement joystick/i.test(sn)){var pj={};(typeof REP_JOYSTICK_OPTS!=='undefined'?REP_JOYSTICK_OPTS:['Original','Hall effect']).forEach(function(q){pj[q]=0;});return {name:sn,kind:'joystick',prices:pj};}
      if(/^connecteur de charge$/i.test(sn))return {name:sn,kind:'connector',prices:{'Nettoyage':29,'Remplacement':0}};
      return {name:sn,kind:'single',prices:{'prix':0}};
    });
    var id=(mgrCat+'_'+brand+'_'+name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')+'_'+Date.now().toString(36).slice(-4);
    var rep=repairsRef();rep.push({id:id,cat:mgrCat,brand:brand,name:name,order:maxOrder+1,services:services});saveRef();renderManager();
  };

  /* restaurer l'état admin (accueil) */
  if(admin){var b=el('homeAdminBtn');if(b){b.classList.add('is-on');b.textContent='⚙ Admin ✓';}['homeDelaysBtn','homeSaveBtn'].forEach(function(id){var e=el(id);if(e)e.style.display='';});}
})();
