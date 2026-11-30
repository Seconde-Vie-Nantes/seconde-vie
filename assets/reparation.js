/* ═══════════════════════════════════════════════════════════
   SECONDE VIE — Réparation (client + admin)
   Structure prix : services[].kind = 'screen'|'connector'|'single'
                    services[].prices = { qualité: prix, ... } ou { prix: x }
   Réparation sans prix (toutes valeurs 0) = masquée côté client.
   ═══════════════════════════════════════════════════════════ */
(function(){
  if(typeof REPAIRS==='undefined'){return;}
  var ON_REPAIR_PAGE=!!document.getElementById('repCatGrid');

  var repairs=[];
  (function(){
    try{
      var v=localStorage.getItem('sv_rep_version'),saved=localStorage.getItem('sv_repairs');
      if(saved&&v&&parseInt(v,10)===REPAIRS_VERSION){repairs=JSON.parse(saved);}
      else{repairs=JSON.parse(JSON.stringify(REPAIRS));localStorage.setItem('sv_rep_version',String(REPAIRS_VERSION));}
    }catch(e){repairs=JSON.parse(JSON.stringify(REPAIRS));}
  })();
  function savePreview(){try{localStorage.setItem('sv_repairs',JSON.stringify(repairs));localStorage.setItem('sv_rep_version',String(REPAIRS_VERSION));}catch(e){}}
  // appliquer overrides délais & images (édités depuis l'accueil)
  try{var od=localStorage.getItem('sv_rep_delays');if(od){var d=JSON.parse(od);for(var k in d)REP_DELAYS[k]=d[k];}}catch(e){}
  try{var oi=localStorage.getItem('sv_rep_images');if(oi){var im=JSON.parse(oi);for(var k2 in im)REP_IMAGES[k2]=im[k2];}}catch(e){}

  var admin=false;try{admin=localStorage.getItem('sv_admin')==='1';}catch(e){}
  var repCat='phone',curModel=null,curSvc=null;

  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function show(which){['repCat','repBrandScreen','repModel','repService'].forEach(function(id){var e=el(id);if(e)e.style.display=(id===which)?'':'none';});window.scrollTo({top:0,behavior:'smooth'});}
  function catMeta(k){for(var i=0;i<REP_CATEGORIES.length;i++)if(REP_CATEGORIES[i][0]===k)return REP_CATEGORIES[i];return [k,'🔧',k];}
  function catTitle(k){var m=catMeta(k);return m[1]+' Réparation '+m[2];}
  function modelsOf(cat){return repairs.filter(function(m){return m.cat===cat;});}
  function svcEmoji(name){return (typeof REP_EMOJI!=='undefined'&&REP_EMOJI[name])||(typeof REP_EMOJI!=='undefined'&&REP_EMOJI['default'])||'🔧';}
  function svcImage(name){return (typeof REP_IMAGES!=='undefined'&&REP_IMAGES[name])?REP_IMAGES[name]:'';}
  function svcDelay(name){return (typeof REP_DELAYS!=='undefined'&&REP_DELAYS[name])?REP_DELAYS[name]:(typeof REP_DEFAULT_DELAY!=='undefined'?REP_DEFAULT_DELAY:'2h');}
  // visuel d'une prestation (image si définie, sinon emoji)
  function svcVisual(name){var img=svcImage(name);return img?('<img class="svc-img" src="'+esc(img)+'" alt="" onerror="this.replaceWith(document.createTextNode(\''+svcEmoji(name)+'\'))">'):('<span>'+svcEmoji(name)+'</span>');}
  // prix mini d'une prestation (le plus bas > 0), ou null si aucun
  function svcMinPrice(s){var min=null;var p=s.prices||{};for(var k in p){var v=p[k];if(v>0&&(min===null||v<min))min=v;}return min;}
  function svcHasPrice(s){return svcMinPrice(s)!==null;}

  /* ════ ÉCRAN 1 : catégories ════ */
  function renderCats(){
    var grid=el('repCatGrid');if(!grid)return;grid.innerHTML='';
    REP_CATEGORIES.forEach(function(c){
      var card=document.createElement('div');card.className='ccard';
      card.innerHTML='<span class="ccard-icon">'+c[1]+'</span><span class="ccard-label">'+esc(c[2])+'</span>';
      card.onclick=function(){repBrands(c[0]);};
      grid.appendChild(card);
    });
  }

  /* ════ ÉCRAN 2 : marques + menu déroulant ════ */
  window.repBrands=function(cat){
    repCat=cat;
    el('repTitle').textContent=catTitle(cat);
    el('repBrandBack').onclick=function(){show('repCat');};
    var bar=el('repBar'),menu=el('repMenu'),wrap=bar.parentNode;
    bar.innerHTML='';menu.innerHTML='';menu.classList.remove('open');
    var byBrand={},order=[];
    var sorted=modelsOf(cat).slice().sort(function(a,b){return (a.order||0)-(b.order||0);});
    sorted.forEach(function(m){var b=m.brand||'Autre';if(!byBrand[b]){byBrand[b]=[];order.push(b);}byBrand[b].push(m);});
    // appliquer l'ordre de marques défini en admin (REP_BRAND_ORDER)
    if(typeof REP_BRAND_ORDER!=='undefined'&&REP_BRAND_ORDER[cat]){
      var bo=REP_BRAND_ORDER[cat];
      order.sort(function(a,b){var ia=bo.indexOf(a),ib=bo.indexOf(b);if(ia<0)ia=999;if(ib<0)ib=999;return ia-ib;});
    }
    function closeMenu(){menu.classList.remove('open');var bs=bar.querySelectorAll('.bbtn');for(var i=0;i<bs.length;i++)bs[i].classList.remove('active');}
    order.forEach(function(brand){
      var btn=document.createElement('button');btn.className='bbtn';btn.textContent=brand;
      function openThis(){
        var bs=bar.querySelectorAll('.bbtn');for(var i=0;i<bs.length;i++)bs[i].classList.remove('active');
        btn.classList.add('active');fillMenu(byBrand[brand],menu);menu.classList.add('open');
        var wr=wrap.getBoundingClientRect(),br=btn.getBoundingClientRect();
        var left=br.left-wr.left;menu.style.top=(br.bottom-wr.top+2)+'px';menu.style.left='0px';
        var mw=menu.offsetWidth,maxL=wrap.offsetWidth-mw;if(left>maxL)left=Math.max(0,maxL);if(left<0)left=0;menu.style.left=left+'px';
      }
      btn.addEventListener('click',function(){if(btn.classList.contains('active')&&menu.classList.contains('open'))closeMenu();else openThis();});
      btn.addEventListener('mouseenter',function(){if(!btn.classList.contains('active'))openThis();});
      bar.appendChild(btn);
    });
    if(!order.length){bar.innerHTML='<p style="color:var(--faint)">Aucun modèle pour cette catégorie'+(admin?' — utilisez « 🗂 Gérer ».':'.')+'</p>';}
    if(wrap._leaveH)wrap.removeEventListener('mouseleave',wrap._leaveH);
    wrap._leaveH=function(e){
      // ne fermer que si la souris quitte vraiment toute la zone (barre + menu)
      var to=e.relatedTarget;
      if(to&&(wrap.contains(to)||menu.contains(to)||bar.contains(to)))return;
      setTimeout(function(){
        // si le curseur est revenu dans la zone entre-temps, ne pas fermer
        if(wrap.matches&&wrap.matches(':hover'))return;
        if(menu.matches&&menu.matches(':hover'))return;
        closeMenu();
      },150);
    };
    wrap.addEventListener('mouseleave',wrap._leaveH);
    show('repBrandScreen');
  };
  function seriesOf(name,brand){
    var raw=name.trim();
    brand=(brand||'').toLowerCase();
    // Apple
    if(brand==='apple'){if(/ipad/i.test(raw))return 'iPad';return 'iPhone';}
    // Samsung : Z / lettre de gamme (S, A, M, J) / XCover
    if(brand==='samsung'){
      if(/xcover/i.test(raw))return 'XCover';
      if(/^z\s|fold|flip/i.test(raw))return 'Série Z';
      var sm=/^([A-Za-z]+)\s?\d/.exec(raw);
      if(sm)return 'Série '+sm[1].toUpperCase();
      return 'Autres';
    }
    // Xiaomi : Xiaomi (numérotés) / Redmi Note / Redmi / Mi / POCO
    if(brand==='xiaomi'){
      var xr=raw.replace(/^xiaomi\s+/i,'');
      if(/redmi\s*note/i.test(xr))return 'Redmi Note';
      if(/redmi/i.test(xr))return 'Redmi';
      if(/poco|pocophone/i.test(xr))return 'POCO';
      if(/^mi\b/i.test(xr))return 'Mi';
      return 'Xiaomi';
    }
    // OnePlus : Nord / OnePlus
    if(brand==='oneplus'){if(/nord/i.test(raw))return 'Nord';return 'OnePlus';}
    // Honor : Magic / X / Honor
    if(brand==='honor'){if(/magic/i.test(raw))return 'Magic';if(/^x\d/i.test(raw))return 'Série X';return 'Honor';}
    // Huawei : P / Mate / Nova
    if(brand==='huawei'){if(/^mate/i.test(raw))return 'Mate';if(/^nova/i.test(raw))return 'Nova';if(/^p\d/i.test(raw))return 'Série P';return 'Huawei';}
    // Oppo : Find / Reno / A
    if(brand==='oppo'){if(/find/i.test(raw))return 'Find';if(/reno/i.test(raw))return 'Reno';if(/^a\d/i.test(raw))return 'Série A';return 'Oppo';}
    // Sony : Xperia
    if(brand==='sony')return 'Xperia';
    // Google : Pixel
    if(brand==='google')return 'Pixel';
    // Motorola : Edge / G / Razr
    if(brand==='motorola'){if(/edge/i.test(raw))return 'Edge';if(/razr/i.test(raw))return 'Razr';if(/^g\d/i.test(raw))return 'Série G';return 'Motorola';}
    // Nokia : G / X / numérotés
    if(brand==='nokia'){if(/^g\d/i.test(raw))return 'Série G';if(/^x\d/i.test(raw))return 'Série X';return 'Nokia';}
    // Vivo : X / V / Y
    if(brand==='vivo'){var vm=/^([XVY])\d/i.exec(raw);if(vm)return 'Série '+vm[1].toUpperCase();return 'Vivo';}
    // Asus : ROG / Zenfone
    if(brand==='asus'){if(/rog/i.test(raw))return 'ROG';if(/zenfone/i.test(raw))return 'Zenfone';return 'Asus';}
    // LG : V / G / K / autres (Wing, Velvet)
    if(brand==='lg'){var lm=/^([VGK])\d/i.exec(raw);if(lm)return 'Série '+lm[1].toUpperCase();return 'LG';}
    // HTC : U / One / Desire
    if(brand==='htc'){if(/^u\d|^u1/i.test(raw))return 'Série U';if(/^one/i.test(raw))return 'One';if(/desire/i.test(raw))return 'Desire';return 'HTC';}
    // BlackBerry : KEY / autres
    if(brand==='blackberry'){if(/key/i.test(raw))return 'KEY';return 'BlackBerry';}
    // Wiko / Alcatel / autres : tout sous la marque
    // défaut : 1er mot ou la marque
    var bm=/^([A-Za-z]+)\s?\d/.exec(raw);
    if(bm&&bm[1].length<=2)return 'Série '+bm[1].toUpperCase();
    return brand?brand.charAt(0).toUpperCase()+brand.slice(1):'Modèles';
  }
  function fillMenu(models,menu){
    var inner=document.createElement('div');inner.className='bmenu-in';
    // regrouper par gamme
    var groups={},order=[];
    models.forEach(function(m){var s=seriesOf(m.name,m.brand);if(!groups[s]){groups[s]=[];order.push(s);}groups[s].push(m);});
    // si une seule gamme (ou très peu de modèles), garder une colonne simple "Modèles"
    var manyGroups=order.length>1;
    if(!manyGroups){
      var col0=document.createElement('div');col0.className='bcol';
      var list0=document.createElement('div');list0.className='bcol-list';
      models.forEach(function(m){list0.appendChild(modelItem(m));});
      col0.appendChild(list0);inner.appendChild(col0);
    }else{
      order.forEach(function(s){
        var col=document.createElement('div');col.className='bcol';
        var t=document.createElement('div');t.className='bcol-t';t.textContent=s;col.appendChild(t);
        var list=document.createElement('div');list.className='bcol-list';
        groups[s].forEach(function(m){list.appendChild(modelItem(m));});
        col.appendChild(list);inner.appendChild(col);
      });
    }
    menu.innerHTML='';menu.appendChild(inner);
  }
  function modelItem(m){
    var item=document.createElement('div');item.className='bmodel-dd';
    item.innerHTML='<span class="bmodel-n"></span>';
    item.querySelector('.bmodel-n').textContent=m.name;
    item.onclick=function(){openModel(m.id);};
    return item;
  }

  /* ════ ÉCRAN 3 : prestations ════ */
  function openModel(id){
    curModel=repairs.filter(function(m){return m.id===id;})[0];if(!curModel)return;
    el('repModelBrand').textContent=(curModel.brand||catMeta(curModel.cat)[2]);
    el('repModelTitle').textContent=curModel.name;
    el('qualireparBar').style.display=(curModel.cat==='phone'||curModel.cat==='tablet')?'':'none';
    el('repModelBack').onclick=function(){show('repBrandScreen');};
    renderServices();renderAdminSvcAdd();
    show('repModel');
  }
  function renderServices(){
    var grid=el('repSvcGrid');grid.innerHTML='';grid.className='svc-list';
    (curModel.services||[]).forEach(function(s,si){
      var hasPrice=svcHasPrice(s);
      if(!hasPrice&&!admin)return;
      var min=svcMinPrice(s);
      var priceTxt=hasPrice?((s.kind==='screen'?'à partir de ':'')+min+' €'):'<span style="color:var(--faint)">à compléter</span>';
      var c=document.createElement('button');c.className='svc-row svc-clickable'+(hasPrice?'':' qual-na');
      c.innerHTML='<div class="svc-row-icon">'+svcVisual(s.name)+'</div><div class="svc-row-name">'+esc(s.name)+'</div><div class="svc-row-delay">⏱ '+esc(svcDelay(s.name))+'</div><div class="svc-row-price">'+priceTxt+'</div><div class="svc-arrow">›</div>';
      c.onclick=function(){openService(si);};
      grid.appendChild(c);
    });
  }

  /* ════ ÉCRAN 4 : détail prestation ════ */
  function openService(si){
    curSvc={idx:si,data:curModel.services[si]};
    el('repServiceModel').textContent=curModel.name;
    el('repServiceTitle').textContent=curSvc.data.name;
    el('repServiceBack').onclick=function(){show('repModel');};
    renderQualities();renderAdminQualAdd();
    show('repService');
  }
  function renderQualities(){
    var grid=el('repQualGrid');grid.innerHTML='';
    var s=curSvc.data,p=s.prices||{},delay=svcDelay(s.name);
    var keys=Object.keys(p);
    // pour 'single', une seule entrée 'prix' -> libellé neutre
    var any=false;
    keys.forEach(function(label,qi){
      var price=p[label];
      var avail=price>0;
      if(!avail&&!admin)return; // masquer côté client
      any=true;
      var showLabel=(s.kind==='single')?(curSvc.data.name):label;
      var card=document.createElement('div');card.className='qual-card'+(avail?'':' qual-na');
      var adminBtns=admin?'<div class="rep-card-admin"><button title="Modifier le prix" onclick="repEditPrice(\''+esc(label).replace(/'/g,"\\'")+'\')">✏️</button></div>':'';
      card.innerHTML='<div class="qual-head"><span class="qual-label">'+esc(showLabel)+'</span>'+adminBtns+'</div><div class="qual-price">'+(avail?(price+' €'):'—')+'</div>'+(delay&&delay!=='—'?'<div class="qual-delay">⏱ '+esc(delay)+'</div>':'');
      grid.appendChild(card);
    });
    if(!any){grid.innerHTML='<p style="color:var(--faint)">Prix à définir.</p>';}
  }

  /* ════ ADMIN ════ */
  window.repToggleAdmin=function(){
    admin=!admin;try{localStorage.setItem('sv_admin',admin?'1':'0');}catch(e){}
    document.body.classList.toggle('admin',admin);
    var b=el('repAdminBtn');b.classList.toggle('is-on',admin);b.textContent=admin?'⚙ Admin ✓':'⚙ Admin';
    el('repSaveBtn').style.display=admin?'':'none';el('repManageBtn').style.display=admin?'':'none';
    rerenderCurrent();
  };
  function rerenderCurrent(){
    renderCats();
    if(el('repBrandScreen').style.display!=='none')window.repBrands(repCat);
    if(el('repModel').style.display!=='none'&&curModel){renderServices();renderAdminSvcAdd();}
    if(el('repService').style.display!=='none'&&curSvc){renderQualities();renderAdminQualAdd();}
  }
  function renderAdminSvcAdd(){var box=el('repAdminSvcAdd');if(!box)return;box.style.display=admin?'':'none';box.innerHTML=admin?'<button class="cbtn cbtn-p" onclick="repAddSvc()">+ Ajouter une prestation</button>':'';}
  function renderAdminQualAdd(){var box=el('repAdminQualAdd');if(!box)return;box.style.display=(admin&&curSvc&&curSvc.data.kind==='screen')?'':'none';box.innerHTML=(admin&&curSvc&&curSvc.data.kind==='screen')?'<button class="cbtn cbtn-p" onclick="repAddScreenQual()">+ Ajouter une qualité d\'écran</button>':'';}

  function openForm(html){var m=el('repFormModal');m.innerHTML=html;el('repFormOverlay').classList.add('open');}
  window.repCloseForm=function(){el('repFormOverlay').classList.remove('open');};

  /* éditer le prix d'une qualité/option */
  window.repEditPrice=function(label){
    var p=curSvc.data.prices;
    openForm('<div class="modal-head"><h2>Prix — '+esc(curSvc.data.kind==='single'?curSvc.data.name:label)+'</h2><button class="x" onclick="repCloseForm()">✕</button></div>'+
      '<div class="field"><label>Prix (€) — 0 = masqué côté client</label><input id="pf_price" type="number" min="0" value="'+(p[label]||'')+'"></div>'+
      '<div style="display:flex;gap:.6rem;margin-top:1rem"><button class="cbtn cbtn-p" onclick="repSavePrice(\''+esc(label).replace(/\x27/g,"\\x27")+'\')">Enregistrer</button><button class="cbtn cbtn-m" onclick="repCloseForm()">Annuler</button></div>');
  };
  window.repSavePrice=function(label){
    var v=parseFloat(el('pf_price').value)||0;curSvc.data.prices[label]=v;savePreview();repCloseForm();renderQualities();
  };
  window.repAddScreenQual=function(){
    var lab=prompt('Nom de la qualité d\'écran :');if(!lab)return;curSvc.data.prices[lab]=0;savePreview();renderQualities();
  };

  /* gestionnaire (tableau) */
  window.repOpenManager=function(){window.location.hash='';if(window.REP_MANAGER)window.REP_MANAGER.open(repCat);};

  /* prestations (ajout/suppr) */
  window.repAddSvc=function(){var name=prompt('Nom de la prestation :');if(!name)return;
    var kind='single',prices={'prix':0};
    if(/écran|ecran/i.test(name)){kind='screen';prices={};(REP_SCREEN_QUALS||['LCD','OLED']).forEach(function(q){prices[q]=0;});}
    else if(/connecteur/i.test(name)){kind='connector';prices={'Nettoyage':29,'Remplacement':0};}
    curModel.services.push({name:name,kind:kind,prices:prices});savePreview();renderServices();
  };
  window.repEditSvc=function(si){ /* renommage désactivé */ };
  window.repDeleteSvc=function(si){if(!confirm('Supprimer cette prestation ?'))return;curModel.services.splice(si,1);savePreview();renderServices();};

  /* export */
  window.repSaveFile=function(){
    var dl={};try{dl=JSON.parse(localStorage.getItem('sv_rep_delays')||'null')||REP_DELAYS;}catch(e){dl=REP_DELAYS;}
    var ig={};try{ig=JSON.parse(localStorage.getItem('sv_rep_images')||'null')||REP_IMAGES;}catch(e){ig=REP_IMAGES;}
    var out='/* ════════════════════════════════════════════════════════════\n   SECONDE VIE — DONNÉES RÉPARATION (généré via Admin)\n   Remplace assets/repairs-data.js par ce fichier pour publier.\n   ════════════════════════════════════════════════════════════ */\n\n';
    out+='var REPAIRS_VERSION='+(REPAIRS_VERSION+1)+';\n\n';
    out+='var REP_DEVIS_PRICE='+(typeof REP_DEVIS_PRICE!=='undefined'?REP_DEVIS_PRICE:39)+';\n';
    out+='var REP_DEFAULT_DELAY='+JSON.stringify(typeof REP_DEFAULT_DELAY!=='undefined'?REP_DEFAULT_DELAY:'2h')+';\n\n';
    out+='var REP_CATEGORIES='+JSON.stringify(REP_CATEGORIES)+';\n\n';
    out+='var REP_DEFAULT_SERVICES='+JSON.stringify(REP_DEFAULT_SERVICES,null,2)+';\n\n';
    out+='var REP_SCREEN_QUALS='+JSON.stringify(REP_SCREEN_QUALS)+';\n';
    out+='var REP_CONNECTOR_OPTS='+JSON.stringify(REP_CONNECTOR_OPTS)+';\n';
    out+='var REP_JOYSTICK_OPTS='+JSON.stringify(typeof REP_JOYSTICK_OPTS!=='undefined'?REP_JOYSTICK_OPTS:['Original','Hall effect'])+';\n\n';
    out+='var REP_DELAYS='+JSON.stringify(dl,null,2)+';\n\n';
    out+='var REP_IMAGES='+JSON.stringify(ig,null,2)+';\n\n';
    out+='var REP_EMOJI='+JSON.stringify(REP_EMOJI,null,2)+';\n\n';
    var _bo={};try{_bo=JSON.parse(localStorage.getItem('sv_rep_brand_order')||'null')||(typeof REP_BRAND_ORDER!=='undefined'?REP_BRAND_ORDER:{});}catch(e){_bo=(typeof REP_BRAND_ORDER!=='undefined'?REP_BRAND_ORDER:{});}
    out+='var REP_BRAND_ORDER='+JSON.stringify(_bo,null,2)+';\n\n';
    out+='function rmk(id,cat,brand,name,order,services){return {id:id,cat:cat,brand:brand||\'\',name:name,order:order||0,services:services||[]};}\n\n';
    out+='var REPAIRS=[\n';
    out+=repairs.map(function(m){return '  rmk('+JSON.stringify(m.id)+','+JSON.stringify(m.cat)+','+JSON.stringify(m.brand)+','+JSON.stringify(m.name)+','+JSON.stringify(m.order||0)+','+JSON.stringify(m.services)+')';}).join(',\n');
    out+='\n];\n';
    try{var blob=new Blob([out],{type:'text/javascript'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download='repairs-data.js';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(url);a.remove();},100);}catch(e){alert('Export impossible : '+e.message);}
  };

  /* partage pour le gestionnaire (tableau) + accueil */
  window.REP_SHARED={get repairs(){return repairs;},set repairs(v){repairs=v;},savePreview:savePreview,catMeta:catMeta,modelsOf:modelsOf,svcMinPrice:svcMinPrice};

  if(!ON_REPAIR_PAGE)return;
  if(admin){document.body.classList.add('admin');var b=el('repAdminBtn');b.classList.add('is-on');b.textContent='⚙ Admin ✓';el('repSaveBtn').style.display='';el('repManageBtn').style.display='';}
  renderCats();show('repCat');
})();
