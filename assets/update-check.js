/* ════════════════════════════════════════════════
   SECONDE VIE — Vérifie au lancement si une nouvelle
   version du site est en ligne, et recharge la page
   automatiquement si c'est le cas (au lieu de rester
   bloqué sur une version mise en cache par le navigateur).
   ════════════════════════════════════════════════ */
(function(){
  try{
    var KEY='sv_site_version';
    fetch('/version.json?_='+Date.now(),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(d){
        if(!d||!d.v)return;
        var cur=localStorage.getItem(KEY);
        if(cur&&cur!==d.v){
          localStorage.setItem(KEY,d.v);
          location.reload();
        }else if(!cur){
          localStorage.setItem(KEY,d.v);
        }
      })
      .catch(function(){});
  }catch(e){}
})();
