/*!
 * access-gate.js — Réserve la boutique aux réparateurs (admin) et aux
 * clients partenaires ; masque les liens d'accès à la boutique pour
 * tout le monde d'autre (visiteur anonyme ou client standard).
 *
 * Deux usages, sur le même fichier :
 *   1) <script src="assets/access-gate.js?v=1"></script>
 *      Révèle les éléments ".shop-gate" (masqués par défaut en CSS)
 *      une fois l'accès confirmé réparateur/partenaire.
 *   2) <script src="assets/access-gate.js?v=1" data-gate-page></script>
 *      En plus de ce qui précède, redirige immédiatement vers index.html
 *      si le visiteur n'est ni réparateur ni partenaire. À poser le plus
 *      tôt possible dans la page (avant les scripts de contenu).
 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://bagucelglclcssoclyaw.supabase.co";
  var SUPABASE_KEY = "sb_publishable_AMjguQV7hN0iXFLhhUhIiw_kgsK9B3O";
  var SESSION_KEY = "sb-bagucelglclcssoclyaw-auth-token";
  var isGatePage = !!(document.currentScript && document.currentScript.hasAttribute("data-gate-page"));

  // Redirection immédiate si on sait déjà, sans attendre le réseau, qu'il
  // n'y a aucune session : c'est le cas le plus fréquent (visiteur anonyme).
  var session = readSession();
  if (isGatePage && !session) {
    location.replace("index.html");
    return;
  }

  function readSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token || !s.user || !s.user.id) return null;
      if (s.expires_at && Date.now() / 1000 > s.expires_at) return null;
      return s;
    } catch (e) {
      return null;
    }
  }

  function getJSON(path) {
    return fetch(SUPABASE_URL + "/rest/v1/" + path, {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + session.access_token }
    }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }

  function checkAccess() {
    if (!session) return Promise.resolve(false);
    var repCheck = getJSON("repairers?select=user_id&user_id=eq." + encodeURIComponent(session.user.id))
      .then(function (rows) { return !!(rows && rows.length); });
    var partnerCheck = getJSON("clients?select=is_partner&auth_user_id=eq." + encodeURIComponent(session.user.id))
      .then(function (rows) { return !!(rows && rows.length && rows[0].is_partner); });
    return Promise.all([repCheck, partnerCheck]).then(function (res) { return res[0] || res[1]; });
  }

  window.SV_ACCESS = { checkAccess: checkAccess };

  checkAccess().then(function (ok) {
    if (!ok) {
      if (isGatePage) location.replace("index.html");
      return;
    }
    var els = document.querySelectorAll(".shop-gate");
    for (var i = 0; i < els.length; i++) els[i].classList.add("is-visible");
    document.dispatchEvent(new CustomEvent("sv-access-granted"));
  });
})();
