(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function frDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }
  function render() {
    var root = document.getElementById("articleRoot");
    if (!root) return;
    var params = new URLSearchParams(location.search);
    var id = params.get("id");
    var list = window.ARTICLES || [];
    var art = list.find(function (a) { return a.id === id; });
    if (!art) {
      root.innerHTML =
        '<div class="art-notfound"><p class="art-breadcrumb"><a href="boutique.html">← Retour à la boutique</a></p>' +
        "<h1>Article introuvable</h1><p>" +
        (id ? "Aucun article ne correspond à « " + esc(id) + " »." : "Aucun identifiant d'article dans le lien.") +
        "</p></div>";
      document.title = "Article introuvable — Seconde Vie";
      return;
    }
    document.title = art.titre + " — Seconde Vie";
    root.innerHTML =
      '<p class="art-breadcrumb"><a href="boutique.html">← Retour à la boutique</a></p>' +
      '<div class="art-head">' +
      (art.categorie ? '<span class="cat">' + esc(art.categorie) + "</span>" : "") +
      "<h1>" + esc(art.titre) + "</h1>" +
      '<div class="meta">' +
      [art.auteur, frDate(art.date)].filter(Boolean).join(" · ") +
      "</div></div>" +
      (art.image ? '<img class="art-cover" src="' + esc(art.image) + '" alt="">' : "") +
      '<div class="art-body">' + (art.contenuHtml || "") + "</div>";
  }
  window.toggleAdmin = function () {
    var btn = document.getElementById("adminBtn");
    var bar = document.getElementById("adminBar");
    var on = btn && btn.classList.toggle("on");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "adminBar";
      bar.className = "admin-bar";
      bar.textContent = "Mode réparateur : cette page n'est pas mise en avant côté client, mais le lien reste accessible si quelqu'un le connaît.";
      document.body.insertBefore(bar, document.querySelector("main"));
    }
    bar.style.display = on ? "block" : "none";
  };
  document.addEventListener("DOMContentLoaded", render);
})();
