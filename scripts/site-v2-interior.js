(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  const slugify = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const imagePath = (value) => {
    const path = String(value || "").trim();
    return path.startsWith("/") && !path.startsWith("//") ? path : "";
  };
  const safeHttps = (value) => {
    try { const u = new URL(value); return u.protocol === "https:" ? u.href : ""; }
    catch { return ""; }
  };
  const fmtDate = (value, options = { day: "numeric", month: "long", year: "numeric" }) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", options).format(date);
  };
  async function json(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("Chargement impossible : " + path);
    return response.json();
  }
  async function articles() {
    const data = await json("/content/actus.json");
    return (Array.isArray(data.actus) ? data.actus : []).map((a) => ({...a, _slug: a.slug || slugify(a.title)}))
      .sort((a,b) => new Date(b.date) - new Date(a.date));
  }
  function articleCard(a) {
    const imgs = Array.isArray(a.images) ? a.images : (a.image ? [a.image] : []);
    const img = imagePath(imgs[0]);
    const excerpt = String(a.text || "").replace(/\s+/g, " ").trim();
    const short = excerpt.length > 190 ? excerpt.slice(0,187).trimEnd() + "…" : excerpt;
    return `<article class="tc-article-card" data-search="${esc((a.title || "") + " " + short).toLowerCase()}">
      <a href="actu-detail.html?article=${encodeURIComponent(a._slug)}">
        ${img ? `<img src="${esc(img)}" alt="${esc(a.title || "Actualité Tinchebray Cyclo")}" loading="lazy">` : ""}
        <div class="tc-article-body"><time datetime="${esc(a.date || "")}">${esc(fmtDate(a.date))}</time>
          <h2>${esc(a.title || "Actualité du club")}</h2><p>${esc(short)}</p><span class="tc-read-more">Lire l'article →</span>
        </div>
      </a></article>`;
  }
  async function renderArticleList() {
    const root = $("#tcArticleGrid");
    if (!root) return;
    try {
      const all = await articles();
      root.innerHTML = all.length ? all.map(articleCard).join("") : '<p class="tc-empty-state">Aucune actualité n’est publiée pour le moment.</p>';
      const search = $("#tcArticleSearch");
      if (search) search.addEventListener("input", () => {
        const q = search.value.toLowerCase().trim();
        root.querySelectorAll(".tc-article-card").forEach(card => {
          card.hidden = !card.dataset.search.includes(q);
        });
      });
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p class="tc-empty-state">Les actualités ne sont pas disponibles pour le moment.</p>';
    }
  }
  async function renderArticleDetail() {
    const root = $("#tcArticleDetail");
    if (!root) return;
    try {
      const all = await articles();
      const wanted = new URLSearchParams(location.search).get("article");
      const article = all.find(a => a._slug === wanted);
      if (!article) {
        root.innerHTML = '<div class="tc-empty-state"><h1>Article introuvable</h1><p>Cette actualité n’est peut-être plus disponible.</p><a class="tc-button" href="actualites.html">Retour aux actualités</a></div>';
        return;
      }
      const imgs = (Array.isArray(article.images) && article.images.length ? article.images : (article.image ? [article.image] : [])).map(imagePath).filter(Boolean);
      const cover = imgs[0] || "";
      const gallery = imgs.slice(1).map(src => `<img src="${esc(src)}" alt="${esc(article.title || "Photo de l'actualité")}" loading="lazy">`).join("");
      root.innerHTML = `
        <div class="tc-article-detail">
          <a class="tc-read-more" href="actualites.html">← Toutes les actualités</a>
          <p><time datetime="${esc(article.date || "")}">${esc(fmtDate(article.date))}</time></p>
          <h1>${esc(article.title || "Actualité Tinchebray Cyclo")}</h1>
          ${cover ? `<img class="tc-article-cover" src="${esc(cover)}" alt="${esc(article.title || "Photo de l'actualité")}">` : ""}
          <div class="tc-article-text">${esc(article.text || "")}</div>
          ${gallery ? `<div class="tc-article-gallery">${gallery}</div>` : ""}
          <p style="margin-top:30px"><button class="tc-button" type="button" id="tcShareArticle">Partager l'article ↗</button></p>
        </div>`;
      $("#tcShareArticle")?.addEventListener("click", async () => {
        const share = { title: article.title || "Tinchebray Cyclo", text: article.title || "", url: location.href };
        try {
          if (navigator.share) await navigator.share(share);
          else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(location.href);
            $("#tcShareArticle").textContent = "Lien copié ✓";
          }
        } catch (error) { if (error.name !== "AbortError") console.error(error); }
      });
      document.title = (article.title || "Actualité") + " | Tinchebray Cyclo";
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p class="tc-empty-state">Impossible de charger cette actualité.</p>';
    }
  }
  async function renderEvents() {
    const upcomingRoot = $("#tcEventsUpcoming");
    const archiveRoot = $("#tcEventsArchive");
    if (!upcomingRoot && !archiveRoot) return;
    try {
      const data = await json("/content/evenements.json");
      const events = (Array.isArray(data.evenements) ? data.evenements : [])
        .filter(e => e.date && !Number.isNaN(new Date(e.date).getTime()))
        .sort((a,b) => new Date(a.date) - new Date(b.date));
      const today = new Date(); today.setHours(0,0,0,0);
      const upcoming = events.filter(e => new Date(e.date) >= today);
      const past = events.filter(e => new Date(e.date) < today).reverse();
      const card = (e, isPast) => {
        const img = imagePath(e.image);
        const link = safeHttps(e.lien);
        return `<article class="tc-event-item">
          ${img ? `<img src="${esc(img)}" alt="${esc(e.titre || "Événement du club")}" loading="lazy">` : ""}
          <div class="tc-event-body-light">
            <span class="tc-event-status ${isPast ? "tc-event-status--past" : ""}">${isPast ? "Édition passée" : "À venir"}</span>
            <time datetime="${esc(e.date)}">${esc(fmtDate(e.date,{weekday:"long",day:"numeric",month:"long",year:"numeric"}))}</time>
            <h3>${esc(e.titre || "Événement Tinchebray Cyclo")}</h3>
            <p>${esc(e.description || "")}</p>
            ${link && !isPast ? `<a class="tc-read-more" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Inscriptions et informations ↗</a>` : ""}
          </div></article>`;
      };
      if (upcomingRoot) upcomingRoot.innerHTML = upcoming.length ? upcoming.map(e => card(e,false)).join("") : '<p class="tc-empty-state">Aucun événement à venir n’est encore publié. Les prochains rendez-vous seront annoncés ici.</p>';
      if (archiveRoot) archiveRoot.innerHTML = past.length ? past.map(e => card(e,true)).join("") : '<p class="tc-empty-state">Les archives seront bientôt complétées.</p>';
    } catch (error) {
      console.error(error);
      if (upcomingRoot) upcomingRoot.innerHTML = '<p class="tc-empty-state">Impossible de charger les événements.</p>';
      if (archiveRoot) archiveRoot.innerHTML = "";
    }
  }
  async function renderTariffs() {
    const root = $("#tcTariffs");
    if (!root) return;
    try {
      const data = await json("/content/tarifs.json");
      const rows = Array.isArray(data.licences) ? data.licences : [];
      root.innerHTML = rows.map(row => `<article class="tc-tariff-card"><h3>${esc(row.type)}</h3><div class="tc-tariff-price">${esc(row.tarif)}</div></article>`).join("");
      const year = $("#tcTariffYear");
      if (year) year.textContent = data.annee || "";
    } catch (error) {
      console.error(error);
      root.innerHTML = '<p class="tc-empty-state">Les tarifs ne sont pas disponibles actuellement. Contactez le club pour les connaître.</p>';
    }
  }
  async function renderParcours() {
    const routeRoot = $("#tcParcoursRoute");
    const vttRoot = $("#tcParcoursVtt");
    if (!routeRoot && !vttRoot) return;

    const localFile = (value) => {
      const path = String(value || "").trim();
      return path.startsWith("/documents/gpx/") && !path.includes("..") ? path : "";
    };

    try {
      const data = await json("/content/parcours.json");
      const items = Array.isArray(data.parcours) ? data.parcours : [];
      const renderCard = (item) => {
        const file = localFile(item.fichier);
        const drive = safeHttps(item.lien);
        const href = file || drive;
        const distance = item.distance ? esc(item.distance) + " km" : "";
        const elevation = item.denivele ? esc(item.denivele) + " m D+" : "";
        return `<article class="tc-info-card tc-gpx-card">
          <span class="tc-info-icon">${item.pratique === "vtt" ? "🚵" : "🚴"}</span>
          <h3>${esc(item.titre || "Parcours du club")}</h3>
          <div class="tc-gpx-metrics">${distance ? `<strong>${distance}</strong>` : ""}${elevation ? `<strong>${elevation}</strong>` : ""}</div>
          ${item.description ? `<p>${esc(item.description)}</p>` : ""}
          ${href ? `<a class="tc-button tc-gpx-download" href="${esc(href)}" ${file ? "download" : 'target="_blank" rel="noopener noreferrer"'}>Télécharger le GPX <span aria-hidden="true">↓</span></a>` : '<span class="tc-gpx-pending">Fichier GPX à ajouter</span>'}
        </article>`;
      };
      const routeItems = items.filter(item => item.pratique === "route");
      const vttItems = items.filter(item => item.pratique === "vtt");
      const empty = '<p class="tc-empty-state">Les parcours seront ajoutés ici par le club.</p>';
      if (routeRoot) routeRoot.innerHTML = routeItems.length ? routeItems.map(renderCard).join("") : empty;
      if (vttRoot) vttRoot.innerHTML = vttItems.length ? vttItems.map(renderCard).join("") : empty;
    } catch (error) {
      console.error(error);
      if (routeRoot) routeRoot.innerHTML = '<p class="tc-empty-state">Impossible de charger les parcours route.</p>';
      if (vttRoot) vttRoot.innerHTML = '<p class="tc-empty-state">Impossible de charger les parcours VTT.</p>';
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderArticleList();
    renderArticleDetail();
    renderEvents();
    renderTariffs();
    renderParcours();
  });
})();