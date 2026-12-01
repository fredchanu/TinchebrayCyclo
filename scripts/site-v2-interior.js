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
  const fmtDate = (value, options = { day: "numeric", month: "long", year: "numeric" }) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", options).format(date);
  };
  const safeHttps = (value) => {
    try {
      const url = new URL(String(value || ""), window.location.origin);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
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
  function articleImages(article) {
    const sourceImages = Array.isArray(article.images) && article.images.length
      ? article.images
      : (article.image ? [article.image] : []);
    return [...new Set(sourceImages.map(imagePath).filter(Boolean))];
  }
  function articleExcerpt(article, maxLength = 175) {
    const text = String(article.text || "").replace(/\s+/g, " ").trim();
    return text.length > maxLength ? text.slice(0, maxLength - 1).trimEnd() + "…" : text;
  }
  function articleSearchText(article) {
    return (String(article.title || "") + " " + String(article.text || "").replace(/\s+/g, " ")).toLowerCase();
  }
  function articleCard(article) {
    const img = articleImages(article)[0] || "";
    const title = article.title || "Actualité du club";
    const excerpt = articleExcerpt(article, 145);
    const media = img
      ? '<img src="' + esc(img) + '" alt="' + esc(title) + '" loading="lazy">'
      : '<div class="tc-news-card-placeholder" aria-hidden="true"><span>TC</span></div>';
    return '<article class="tc-article-card tc-news-entry" data-search="' + esc(articleSearchText(article)) + '">' +
      '<a href="actu-detail.html?article=' + encodeURIComponent(article._slug) + '">' +
        '<div class="tc-news-card-media">' + media + '</div>' +
        '<div class="tc-article-body">' +
          '<time datetime="' + esc(article.date || "") + '">' + esc(fmtDate(article.date)) + '</time>' +
          '<h3>' + esc(title) + '</h3>' +
          '<p>' + esc(excerpt) + '</p>' +
          '<span class="tc-news-card-link">Lire l\'actualité <span aria-hidden="true">→</span></span>' +
        '</div></a></article>';
  }
  function featuredArticleCard(article) {
    const img = articleImages(article)[0] || "";
    const title = article.title || "Actualité du club";
    const excerpt = articleExcerpt(article, 280);
    const media = img
      ? '<img src="' + esc(img) + '" alt="' + esc(title) + '">'
      : '<div class="tc-news-featured-placeholder" aria-hidden="true"><span>TC</span></div>';
    return '<article class="tc-news-featured-card tc-news-entry" data-search="' + esc(articleSearchText(article)) + '">' +
      '<a class="tc-news-featured-link" href="actu-detail.html?article=' + encodeURIComponent(article._slug) + '">' +
        '<div class="tc-news-featured-media">' + media + '</div>' +
        '<div class="tc-news-featured-content">' +
          '<div class="tc-news-featured-meta"><span>À la une</span><time datetime="' + esc(article.date || "") + '">' + esc(fmtDate(article.date)) + '</time></div>' +
          '<h2>' + esc(title) + '</h2>' +
          '<p>' + esc(excerpt) + '</p>' +
          '<span class="tc-news-featured-more">Lire l\'actualité <span aria-hidden="true">→</span></span>' +
        '</div></a></article>';
  }
  async function renderArticleList() {
    const root = $("#tcArticleGrid");
    const featuredRoot = $("#tcArticleFeatured");
    if (!root || !featuredRoot) return;
    try {
      const all = await articles();
      const featured = all.find(article => articleImages(article).length) || all[0] || null;
      const others = featured ? all.filter(article => article !== featured) : [];
      featuredRoot.innerHTML = featured
        ? featuredArticleCard(featured)
        : '<p class="tc-empty-state">Aucune actualité n’est publiée pour le moment.</p>';
      root.innerHTML = others.map(articleCard).join("");
      const count = $("#tcNewsCount");
      if (count) count.textContent = all.length + " actualité" + (all.length > 1 ? "s" : "") + " publiée" + (all.length > 1 ? "s" : "");
      const collectionHeading = $("#tcNewsCollectionHeading");
      if (collectionHeading) collectionHeading.hidden = others.length === 0;
      const noResults = $("#tcNewsNoResults");
      const search = $("#tcArticleSearch");
      if (search) search.addEventListener("input", () => {
        const query = search.value.toLowerCase().trim();
        const entries = document.querySelectorAll(".tc-news-entry");
        let visibleCount = 0;
        entries.forEach(entry => {
          const visible = (entry.dataset.search || "").includes(query);
          entry.hidden = !visible;
          if (visible) visibleCount += 1;
        });
        if (noResults) noResults.hidden = visibleCount > 0;
      });
    } catch (error) {
      console.error(error);
      featuredRoot.innerHTML = '<p class="tc-empty-state">Les actualités ne sont pas disponibles pour le moment.</p>';
      root.innerHTML = "";
    }
  }
  async function renderArticleDetail() {
    const root = $("#tcArticleDetail");
    if (!root) return;
    try {
      const all = await articles();
      const wanted = new URLSearchParams(location.search).get("article");
      const article = all.find(item => item._slug === wanted);
      if (!article) {
        root.innerHTML = '<div class="tc-empty-state"><h1>Article introuvable</h1><p>Cette actualité n’est peut-être plus disponible.</p><a class="tc-button" href="actualites.html">Retour aux actualités</a></div>';
        return;
      }
      const images = articleImages(article);
      const cover = images[0] || "";
      const paragraphs = String(article.text || "").trim().split(/\n\s*\n/).filter(Boolean)
        .map(paragraph => '<p>' + esc(paragraph).replace(/\n/g, "<br>") + '</p>').join("");
      const gallery = images.slice(1).map((src, index) =>
        '<figure><img src="' + esc(src) + '" alt="' + esc(article.title || "Photo de l\'actualité") + ' — photo ' + (index + 2) + '" loading="lazy"></figure>'
      ).join("");
      root.innerHTML =
        '<article class="tc-article-detail">' +
          '<div class="tc-article-detail-header">' +
            '<a class="tc-article-back" href="actualites.html">← Toutes les actualités</a>' +
            '<time datetime="' + esc(article.date || "") + '">' + esc(fmtDate(article.date)) + '</time>' +
            '<h1>' + esc(article.title || "Actualité Tinchebray Cyclo") + '</h1>' +
          '</div>' +
          (cover ? '<figure class="tc-article-detail-cover"><img src="' + esc(cover) + '" alt="' + esc(article.title || "Photo de l\'actualité") + '"></figure>' : "") +
          '<div class="tc-article-detail-prose">' + (paragraphs || "<p>Retrouvez les dernières nouvelles du club.</p>") + '</div>' +
          (gallery ? '<div class="tc-article-detail-gallery">' + gallery + '</div>' : "") +
          '<div class="tc-article-detail-actions"><button class="tc-button" type="button" id="tcShareArticle">Partager l\'article <span aria-hidden="true">↗</span></button></div>' +
        '</article>';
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
      const [data, galleryData] = await Promise.all([
        json("/content/evenements.json"),
        json("/content/galeries.json").catch(() => ({ galeries: [] }))
      ]);
      const galleryCounts = new Map(
        (Array.isArray(galleryData.galeries) ? galleryData.galeries : [])
          .map(album => [slugify(album.titre), Array.isArray(album.photos) ? album.photos.length : 0])
      );
      const events = (Array.isArray(data.evenements) ? data.evenements : [])
        .filter(event => event.date && !Number.isNaN(new Date(event.date).getTime()))
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const upcoming = events.filter(event => new Date(event.date) >= today);
      const past = events.filter(event => new Date(event.date) < today).reverse();
      const card = (event, isPast) => {
        const image = imagePath(event.image);
        const registration = safeHttps(event.lien);
        const photoCount = galleryCounts.get(slugify(event.titre)) || 0;
        const galleryLink = photoCount
          ? '<a class="tc-event-action tc-event-action--gallery" href="galerie.html?event=' + encodeURIComponent(slugify(event.titre)) + '">Voir l\'album photo <span>' + photoCount + ' photos</span> <b aria-hidden="true">↗</b></a>'
          : "";
        const media = image
          ? '<div class="tc-event-media"><img src="' + esc(image) + '" alt="' + esc(event.titre || "Événement du club") + '" loading="lazy"></div>'
          : '<div class="tc-event-media tc-event-media--empty" aria-hidden="true"><span>TC</span></div>';
        return '<article class="tc-event-item ' + (isPast ? "tc-event-item--past" : "tc-event-item--upcoming") + '">' +
          media +
          '<div class="tc-event-body-light">' +
            '<div class="tc-event-meta"><span class="tc-event-status ' + (isPast ? "tc-event-status--past" : "") + '">' + (isPast ? "Événement passé" : "À venir") + '</span>' +
              '<time datetime="' + esc(event.date) + '">' + esc(fmtDate(event.date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})) + '</time></div>' +
            '<h3>' + esc(event.titre || "Événement Tinchebray Cyclo") + '</h3>' +
            '<p>' + esc(event.description || "") + '</p>' +
            '<div class="tc-event-actions">' +
              (registration && !isPast ? '<a class="tc-event-action" href="' + esc(registration) + '" target="_blank" rel="noopener noreferrer">Inscriptions et informations <b aria-hidden="true">↗</b></a>' : "") +
              galleryLink +
            '</div>' +
          '</div></article>';
      };
      if (upcomingRoot) {
        upcomingRoot.innerHTML = upcoming.length
          ? upcoming.map(event => card(event, false)).join("")
          : '<p class="tc-empty-state">Aucun événement à venir n’est encore publié. Les prochains rendez-vous seront annoncés ici.</p>';

        // Afficher les affiches verticales en entier, sans modifier les photos des archives.
        upcomingRoot.querySelectorAll(".tc-event-item--upcoming .tc-event-media img").forEach(image => {
          const adjustPoster = () => {
            if (!image.naturalWidth || image.naturalHeight <= image.naturalWidth * 1.12) return;
            image.closest(".tc-event-media")?.classList.add("tc-event-media--portrait");
          };
          if (image.complete && image.naturalWidth) {
            adjustPoster();
          } else {
            image.addEventListener("load", adjustPoster, { once: true });
          }
        });
      }
      if (archiveRoot) archiveRoot.innerHTML = past.length
        ? past.map(event => card(event, true)).join("")
        : '<p class="tc-empty-state">Les événements passés seront affichés ici au fil de la saison.</p>';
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


  document.addEventListener("DOMContentLoaded", () => {
    renderArticleList();
    renderArticleDetail();
    renderEvents();
    renderTariffs();
  });
})();