(function () {
  "use strict";

  /* ---------- Référentiels ---------- */
  var CATS = ["Smartphone", "PC / Mac", "Console", "Manette", "Jeu vidéo", "Enceinte", "Accessoire", "Autre"];
  var MARQUES = {
    "Smartphone": ["Apple", "Samsung", "Xiaomi", "Google", "Autre"],
    "PC / Mac": ["Apple", "Dell", "HP", "Lenovo", "Asus", "Autre"],
    "Console": ["Nintendo", "Sony", "Microsoft", "Autre"],
    "Manette": ["Nintendo", "Sony", "Microsoft", "Autre"],
    "Jeu vidéo": ["Nintendo", "Sony", "Microsoft", "Autre"],
    "Enceinte": ["JBL", "Bose", "Autre"],
    "Accessoire": ["Autre"],
    "Autre": ["Autre"]
  };
  var CONNECTIQUES = ["USB-C", "Lightning", "Micro-USB", "Jack 3.5mm", "HDMI", "Autre"];
  var STORAGE_OPTS = ["32 Go", "64 Go", "128 Go", "256 Go", "512 Go", "1 To"];
  var CABLE_LENGTHS = ["0.5 m", "1 m", "1.5 m", "2 m", "3 m"];

  /* ---------- Etat ---------- */
  var ST = { q: "", cat: "", brand: "", photoOnly: false, hideSold: false, sort: "none" };
  var PREVIEW_KEY = "sv_boutique_preview";
  var ADMIN = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function eur(n) {
    if (n == null || isNaN(n)) return "";
    return Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";
  }
  function slugify(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "article";
  }
  function loadPreview() {
    try {
      return JSON.parse(localStorage.getItem(PREVIEW_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }
  function savePreview(list) {
    try {
      localStorage.setItem(PREVIEW_KEY, JSON.stringify(list));
    } catch (e) {}
  }
  var PREVIEW = loadPreview();

  function allProduits() {
    return (window.PRODUITS || []).concat(PREVIEW);
  }

  /* ---------- Prix / photo d'un produit ---------- */
  function premierePhoto(p) {
    for (var i = 0; i < (p.versions || []).length; i++) {
      var v = p.versions[i];
      for (var j = 0; j < (v.colors || []).length; j++) {
        var c = v.colors[j];
        if (c.photos && c.photos.length) return c.photos[0];
      }
    }
    return null;
  }
  function aUnePhoto(p) {
    return !!premierePhoto(p);
  }
  function prixMinMax(p) {
    var prix = [];
    (p.versions || []).forEach(function (v) {
      (v.colors || []).forEach(function (c) {
        if (c.prix != null && c.prix !== "") prix.push(+c.prix);
      });
    });
    if (!prix.length) return null;
    return { min: Math.min.apply(null, prix), max: Math.max.apply(null, prix) };
  }

  /* ---------- Barre de catégories + sous-marques ---------- */
  function renderCatbar() {
    var prods = allProduits();
    var presentes = CATS.filter(function (c) {
      return prods.some(function (p) { return p.cat === c; });
    });
    var html = '<button type="button" class="cat-chip ' + (ST.cat === "" ? "on" : "") + '" onclick="setCat(\'\')">Tous</button>' +
      presentes.map(function (c) {
        return '<button type="button" class="cat-chip ' + (ST.cat === c ? "on" : "") + '" onclick="setCat(\'' + esc(c) + "')\">" + esc(c) + "</button>";
      }).join("");
    document.getElementById("catbarIn").innerHTML = html;

    var sub = document.getElementById("subbrands");
    if (!ST.cat) {
      sub.innerHTML = "";
      return;
    }
    var marques = [...new Set(prods.filter(function (p) { return p.cat === ST.cat; }).map(function (p) { return p.brand; }).filter(Boolean))];
    sub.innerHTML = marques.length
      ? '<button type="button" class="cat-chip ' + (ST.brand === "" ? "on" : "") + '" onclick="setBrand(\'\')">Toutes marques</button>' +
        marques.map(function (m) {
          return '<button type="button" class="cat-chip ' + (ST.brand === m ? "on" : "") + '" onclick="setBrand(\'' + esc(m) + "')\">" + esc(m) + "</button>";
        }).join("")
      : "";
  }
  window.setCat = function (c) {
    ST.cat = c;
    ST.brand = "";
    renderCatbar();
    renderGrid();
  };
  window.setBrand = function (b) {
    ST.brand = b;
    renderCatbar();
    renderGrid();
  };

  /* ---------- Grille ---------- */
  function cardHtml(p) {
    var mm = prixMinMax(p);
    var photo = premierePhoto(p);
    return '<div class="card">' +
      (p.vedette ? '<span class="star">★ Sélection</span>' : "") +
      (p.sold ? '<span class="sold-badge">Rupture</span>' : "") +
      '<div class="photo">' + (photo ? '<img src="' + esc(photo) + '" alt="">' : "📦") + "</div>" +
      '<div class="info">' +
      '<span class="brand-cat">' + esc([p.brand, p.cat].filter(Boolean).join(" · ")) + "</span>" +
      "<h3>" + esc(p.titre || "Sans titre") + "</h3>" +
      (p.desc ? '<p class="desc">' + esc(p.desc) + "</p>" : "") +
      (mm ? '<div class="price">' + (mm.min !== mm.max ? '<span class="from">dès</span>' + eur(mm.min) : eur(mm.min)) + "</div>" : "") +
      "</div>" +
      (p.draft ? '<span class="draft-badge">Brouillon</span>' : "") +
      "</div>";
  }
  function renderGrid() {
    var term = ST.q.trim().toLowerCase();
    var list = allProduits().filter(function (p) {
      if (ST.cat && p.cat !== ST.cat) return false;
      if (ST.brand && p.brand !== ST.brand) return false;
      if (ST.photoOnly && !aUnePhoto(p)) return false;
      if (ST.hideSold && p.sold) return false;
      if (term && [p.titre, p.brand, p.cat, p.desc].filter(Boolean).join(" ").toLowerCase().indexOf(term) < 0) return false;
      return true;
    });
    var cmp = {
      "price-asc": function (a, b) { return (prixMinMax(a) ? prixMinMax(a).min : 1e12) - (prixMinMax(b) ? prixMinMax(b).min : 1e12); },
      "price-desc": function (a, b) { return (prixMinMax(b) ? prixMinMax(b).min : -1) - (prixMinMax(a) ? prixMinMax(a).min : -1); },
      "name-asc": function (a, b) { return String(a.titre || "").localeCompare(String(b.titre || ""), "fr"); },
      "name-desc": function (a, b) { return String(b.titre || "").localeCompare(String(a.titre || ""), "fr"); }
    }[ST.sort];
    if (cmp) list = list.slice().sort(cmp);
    var grid = document.getElementById("grid");
    grid.innerHTML = list.length ? list.map(cardHtml).join("") : '<p class="no-results">Aucun article ne correspond à ta recherche.</p>';
    document.getElementById("shopTitle").textContent = ST.cat || ST.q || ST.brand ? "Résultats" : "Sélectionné pour vous";
  }

  window.onSearch = function (v) {
    ST.q = v || "";
    renderGrid();
  };
  window.togglePhoto = function (btn) {
    ST.photoOnly = !ST.photoOnly;
    btn.classList.toggle("on", ST.photoOnly);
    renderGrid();
  };
  window.toggleHideSold = function (btn) {
    ST.hideSold = !ST.hideSold;
    btn.classList.toggle("on", ST.hideSold);
    renderGrid();
  };
  window.setSort = function (v) {
    ST.sort = v;
    renderGrid();
  };

  /* ---------- Mode admin ---------- */
  window.toggleAdmin = function () {
    ADMIN = !ADMIN;
    document.getElementById("adminBtn").classList.toggle("on", ADMIN);
    document.getElementById("saveFileBtn").style.display = ADMIN ? "" : "none";
    document.getElementById("resetBtn").style.display = ADMIN && PREVIEW.length ? "" : "none";
    document.querySelector(".fab").style.display = ADMIN ? "" : "none";
  };
  window.clearPreview = function () {
    if (!confirm("Effacer les articles ajoutés en aperçu (non enregistrés) ?")) return;
    PREVIEW = [];
    savePreview(PREVIEW);
    document.getElementById("resetBtn").style.display = "none";
    renderCatbar();
    renderGrid();
  };
  window.saveDataFile = function () {
    var articles = (window.ARTICLES || []).map(function (a) { return JSON.stringify(a, null, 2); }).join(",\n  ");
    var produits = allProduits().map(function (p) { return JSON.stringify(p, null, 2); }).join(",\n  ");
    var content = "/* Fichier généré depuis la boutique (bouton Enregistrer). */\n" +
      "var ARTICLES = [\n  " + articles + (articles ? "\n" : "") + "];\n\n" +
      "var PRODUITS = [\n  " + produits + (produits ? "\n" : "") + "];\n";
    var blob = new Blob([content], { type: "text/javascript" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "data.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toastMsg("data.js téléchargé — remplace assets/data.js par ce fichier, puis envoie-le pour mise en ligne.");
  };
  function toastMsg(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#17261f;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;z-index:999;max-width:90vw;text-align:center";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  }

  /* ---------- Formulaire d'ajout ---------- */
  var FORM = {};
  function resetForm() {
    FORM = { connectique: [], versions: [{ label: "", colors: [{ nom: "", prix: "", photos: [] }] }], activeVer: 0, storage: [], compat: [], cable: { embouts: [], lengths: [] } };
  }
  window.openAdd = function () {
    resetForm();
    document.getElementById("formTitle").textContent = "Nouvel article";
    ["f_id", "f_title", "f_desc"].forEach(function (id) { document.getElementById(id).value = ""; });
    document.getElementById("f_cat").value = "";
    document.getElementById("f_sold").checked = false;
    document.getElementById("f_vedette").checked = false;
    document.getElementById("f_boite").checked = false;
    document.getElementById("f_cable").checked = false;
    document.getElementById("f_draft").checked = false;
    document.getElementById("f_verCount").value = "1";
    renderConn();
    refreshBrandOptions("");
    refreshCompat();
    refreshStorage();
    renderVerTabs();
    renderColorEditor();
    toggleCableEditor(true);
    document.getElementById("formOverlay").classList.add("open");
  };
  window.closeOverlay = function (id) {
    document.getElementById(id).classList.remove("open");
  };

  function renderConn() {
    document.getElementById("f_conn").innerHTML = CONNECTIQUES.map(function (c) {
      var on = FORM.connectique.indexOf(c) > -1;
      return '<label class="conn-opt"><input type="checkbox" ' + (on ? "checked" : "") + ' onchange="toggleConn(\'' + esc(c) + "')\"> " + esc(c) + "</label>";
    }).join("");
  }
  window.toggleConn = function (c) {
    var i = FORM.connectique.indexOf(c);
    if (i > -1) FORM.connectique.splice(i, 1);
    else FORM.connectique.push(c);
  };

  window.refreshBrandOptions = function () {
    var cat = document.getElementById("f_cat").value;
    var sel = document.getElementById("f_brand");
    var opts = MARQUES[cat] || ["Autre"];
    sel.innerHTML = '<option value="">—</option>' + opts.map(function (m) { return '<option>' + esc(m) + "</option>"; }).join("");
    document.getElementById("brandField").style.display = cat ? "" : "none";
    document.getElementById("idPreview").textContent = slugify(document.getElementById("f_title").value) || "mon_article";
  };

  window.refreshStorage = function () {
    var cat = document.getElementById("f_cat").value;
    var show = cat === "Smartphone";
    document.getElementById("storageField").style.display = show ? "" : "none";
    if (!show) return;
    var pick = document.getElementById("storagePick");
    pick.innerHTML = '<option value="">+ Ajouter un stockage…</option>' + STORAGE_OPTS.map(function (s) { return "<option>" + s + "</option>"; }).join("");
    renderStorageList();
  };
  function renderStorageList() {
    document.getElementById("storageList").innerHTML = FORM.storage.map(function (s, i) {
      return '<span class="chip-item">' + esc(s.label) + ' <input type="number" style="width:70px;border:1px solid var(--line);border-radius:6px;margin-left:4px" value="' + (s.delta || 0) + '" oninput="setStorageDelta(' + i + ',this.value)" placeholder="+€"> <button onclick="delStorage(' + i + ')">×</button></span>';
    }).join("");
  }
  window.addStorage = function (label) {
    if (!label) return;
    FORM.storage.push({ label: label, delta: 0 });
    renderStorageList();
  };
  window.setStorageDelta = function (i, v) {
    FORM.storage[i].delta = +v || 0;
  };
  window.delStorage = function (i) {
    FORM.storage.splice(i, 1);
    renderStorageList();
  };

  window.refreshCompat = function () {
    var cat = document.getElementById("f_cat").value;
    var show = cat === "Manette";
    document.getElementById("compatField").style.display = show ? "" : "none";
    if (!show) return;
    var pick = document.getElementById("compatPick");
    pick.innerHTML = '<option value="">+ Ajouter un appareil compatible…</option>' + CATS.map(function (c) { return "<option>" + c + "</option>"; }).join("");
    renderCompatList();
  };
  function renderCompatList() {
    document.getElementById("compatList").innerHTML = FORM.compat.map(function (c, i) {
      return '<span class="chip-item">' + esc(c) + ' <button onclick="delCompat(' + i + ')">×</button></span>';
    }).join("");
  }
  window.addCompat = function (c) {
    if (!c || FORM.compat.indexOf(c) > -1) return;
    FORM.compat.push(c);
    renderCompatList();
  };
  window.delCompat = function (i) {
    FORM.compat.splice(i, 1);
    renderCompatList();
  };

  window.setVersionCount = function (n) {
    n = parseInt(n, 10) || 1;
    while (FORM.versions.length < n) FORM.versions.push({ label: "V" + (FORM.versions.length + 1), colors: [{ nom: "", prix: "", photos: [] }] });
    FORM.versions.length = n;
    if (FORM.activeVer >= n) FORM.activeVer = 0;
    renderVerTabs();
    renderColorEditor();
  };
  function renderVerTabs() {
    var box = document.getElementById("versionTabs");
    if (FORM.versions.length <= 1) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }
    box.style.display = "";
    box.innerHTML = '<div class="ver-tabs">' + FORM.versions.map(function (v, i) {
      return '<button type="button" class="' + (FORM.activeVer === i ? "on" : "") + '" onclick="setActiveVer(' + i + ')">' +
        '<input type="text" value="' + esc(v.label || "V" + (i + 1)) + '" style="width:60px;border:0;background:none;color:inherit;font:inherit;text-align:center" onclick="event.stopPropagation()" oninput="renameVer(' + i + ',this.value)"></button>';
    }).join("") + "</div>";
  }
  window.setActiveVer = function (i) {
    FORM.activeVer = i;
    renderVerTabs();
    renderColorEditor();
  };
  window.renameVer = function (i, v) {
    FORM.versions[i].label = v;
  };

  window.renderColorEditor = renderColorEditor;
  function renderColorEditor() {
    var v = FORM.versions[FORM.activeVer];
    document.getElementById("verActiveLbl").textContent = FORM.versions.length > 1 ? "— " + (v.label || "V" + (FORM.activeVer + 1)) : "";
    document.getElementById("f_colors").innerHTML = v.colors.map(function (c, i) {
      return '<div class="color-row"><div class="color-top">' +
        '<input type="text" placeholder="Couleur (ex. Minuit)" value="' + esc(c.nom) + '" oninput="setColorField(' + i + ',\'nom\',this.value)">' +
        '<input type="number" placeholder="Prix €" value="' + (c.prix == null ? "" : c.prix) + '" oninput="setColorField(' + i + ',\'prix\',this.value)">' +
        (v.colors.length > 1 ? '<button onclick="delColor(' + i + ')">×</button>' : "") +
        "</div>" +
        '<input type="file" accept="image/*" multiple onchange="addColorPhotos(' + i + ',this.files)">' +
        (c.photos && c.photos.length ? '<div class="chip-row" style="margin-top:6px">' + c.photos.map(function (ph, j) { return '<span class="chip-item"><img src="' + ph + '" style="width:28px;height:28px;object-fit:cover;border-radius:4px"> <button onclick="delColorPhoto(' + i + "," + j + ')">×</button></span>'; }).join("") + "</div>" : "") +
        "</div>";
    }).join("") + '<button type="button" class="btn-cancel" style="margin-top:4px" onclick="addColor()">+ Ajouter une couleur</button>';
  }
  window.setColorField = function (i, field, val) {
    var v = FORM.versions[FORM.activeVer];
    v.colors[i][field] = field === "prix" ? (val === "" ? "" : +val) : val;
  };
  window.addColor = function () {
    FORM.versions[FORM.activeVer].colors.push({ nom: "", prix: "", photos: [] });
    renderColorEditor();
  };
  window.delColor = function (i) {
    FORM.versions[FORM.activeVer].colors.splice(i, 1);
    renderColorEditor();
  };
  window.addColorPhotos = function (i, files) {
    var v = FORM.versions[FORM.activeVer];
    var remaining = files.length;
    Array.prototype.forEach.call(files, function (f) {
      var r = new FileReader();
      r.onload = function () {
        v.colors[i].photos = v.colors[i].photos || [];
        v.colors[i].photos.push(r.result);
        remaining--;
        if (remaining === 0) renderColorEditor();
      };
      r.readAsDataURL(f);
    });
  };
  window.delColorPhoto = function (i, j) {
    FORM.versions[FORM.activeVer].colors[i].photos.splice(j, 1);
    renderColorEditor();
  };

  window.toggleCableEditor = function (forceHide) {
    var on = !forceHide && document.getElementById("f_cable").checked;
    document.getElementById("cableField").style.display = on ? "" : "none";
    if (!on) return;
    var connBox = document.getElementById("cb_embouts");
    connBox.innerHTML = CONNECTIQUES.map(function (c) {
      var checked = FORM.cable.embouts.indexOf(c) > -1;
      return '<label class="conn-opt"><input type="checkbox" ' + (checked ? "checked" : "") + ' onchange="toggleCableEmbout(\'' + esc(c) + "')\"> " + esc(c) + "</label>";
    }).join("");
    document.getElementById("cb_lenPick").innerHTML = '<option value="">+ Ajouter une longueur…</option>' + CABLE_LENGTHS.map(function (l) { return "<option>" + l + "</option>"; }).join("");
    renderCableLengths();
  };
  window.toggleCableEmbout = function (c) {
    var i = FORM.cable.embouts.indexOf(c);
    if (i > -1) FORM.cable.embouts.splice(i, 1);
    else FORM.cable.embouts.push(c);
  };
  function renderCableLengths() {
    document.getElementById("cb_lengths").innerHTML = FORM.cable.lengths.map(function (l, i) {
      return '<span class="chip-item">' + esc(l.label) + ' <input type="number" style="width:70px;border:1px solid var(--line);border-radius:6px;margin-left:4px" value="' + (l.prix || 0) + '" oninput="setCableLenPrix(' + i + ',this.value)" placeholder="€"> <button onclick="delCableLen(' + i + ')">×</button></span>';
    }).join("");
  }
  window.addCableLength = function (label) {
    if (!label) return;
    FORM.cable.lengths.push({ label: label, prix: 0 });
    renderCableLengths();
  };
  window.setCableLenPrix = function (i, v) {
    FORM.cable.lengths[i].prix = +v || 0;
  };
  window.delCableLen = function (i) {
    FORM.cable.lengths.splice(i, 1);
    renderCableLengths();
  };

  window.saveArticle = function () {
    var titre = document.getElementById("f_title").value.trim();
    if (!titre) {
      alert("Le titre est obligatoire.");
      return;
    }
    var id = document.getElementById("f_id").value.trim() || slugify(titre);
    var produit = {
      id: id,
      cat: document.getElementById("f_cat").value,
      brand: document.getElementById("f_brand").value,
      titre: titre,
      desc: document.getElementById("f_desc").value.trim(),
      connectique: FORM.connectique.slice(),
      versions: FORM.versions,
      storage: FORM.storage,
      compat: FORM.compat,
      vedette: document.getElementById("f_vedette").checked,
      boite: document.getElementById("f_boite").checked,
      cable: document.getElementById("f_cable").checked ? FORM.cable : null,
      sold: document.getElementById("f_sold").checked,
      draft: document.getElementById("f_draft").checked
    };
    PREVIEW.push(produit);
    savePreview(PREVIEW);
    closeOverlay("formOverlay");
    document.getElementById("resetBtn").style.display = "";
    renderCatbar();
    renderGrid();
    toastMsg("Article ajouté à l'aperçu. Pense à « 💾 Enregistrer » pour le garder définitivement.");
  };

  /* input listener pour l'id auto depuis le titre */
  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("f_title").addEventListener("input", function () {
      document.getElementById("idPreview").textContent = slugify(this.value) || "mon_article";
    });
    renderCatbar();
    renderGrid();
    document.querySelector(".fab").style.display = "none";
  });
})();
