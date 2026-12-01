(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const safeImage = (value) => {
    const path = String(value || "").trim();
    return path.startsWith("/") && !path.startsWith("//") ? path : "";
  };

  const slugify = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const safeExternalUrl = (value) => {
    try {
      const url = new URL(value, window.location.origin);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  };

  const formatDate = (value, options = {}) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("fr-FR", options).format(date);
  };

  async function loadJson(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("Impossible de charger " + path);
    return response.json();
  }

  function setupMenu() {
    const toggle = $(".tc-menu-toggle");
    const menu = $("#tcMobileNav");
    if (!toggle || !menu) return;

    const close = () => {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Ouvrir le menu");
    };

    toggle.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
    });

    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }

  function renderEvent(event, galleryPhotoCount = 0) {
    const root = $("#tcUpcomingEvent");
    if (!root) return;

    if (!event) {
      root.innerHTML = `
        <div class="tc-empty-event">
          <span class="tc-eyebrow">Prochain rendez-vous</span>
          <h3>Le prochain événement se prépare.</h3>
          <p>Retrouvez bientôt ici les informations sur les rendez-vous organisés par Tinchebray Cyclo.</p>
          <a class="tc-button tc-button--outline" href="contact.html">Contacter le club <span class="tc-arrow">→</span></a>
        </div>`;
      return;
    }

    const image = safeImage(event.image);
    const registration = safeExternalUrl(event.lien);
    const galleryLink = galleryPhotoCount
      ? `<a class="tc-event-quiet-link" href="galerie.html?event=${encodeURIComponent(slugify(event.titre))}">Voir les photos (${galleryPhotoCount})</a>`
      : "";
    const date = formatDate(event.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const fullDescription = String(event.description || "Les informations complémentaires seront communiquées prochainement.")
      .replace(/\\s+/g, " ").trim();
    const excerpt = fullDescription.length > 205
      ? fullDescription.slice(0, 202).trimEnd() + "…"
      : fullDescription;
    root.innerHTML = `
      <article class="tc-event-card">
        <div class="tc-event-media">
          ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(event.titre || "Événement du club")}" loading="lazy">` : ""}
        </div>
        <div class="tc-event-body">
          <div class="tc-event-date">${escapeHtml(date)}</div>
          <h3>${escapeHtml(event.titre || "Événement Tinchebray Cyclo")}</h3>
          <p>${escapeHtml(excerpt)}</p>
          <div class="tc-event-home-actions">
            ${registration ? `<a class="tc-button" href="${escapeHtml(registration)}" target="_blank" rel="noopener noreferrer">S'inscrire <span class="tc-arrow">↗</span></a>` : ""}
            <a class="tc-event-quiet-link" href="evenements.html">Tous les événements <span aria-hidden="true">→</span></a>
            ${galleryLink}
          </div>
        </div>
      </article>`;

    // Les affiches verticales doivent conserver leur format naturel sur ordinateur et mobile.
    const eventImage = root.querySelector(".tc-event-media img");
    if (eventImage) {
      const adjustImageFit = () => {
        if (!eventImage.naturalWidth || eventImage.naturalHeight <= eventImage.naturalWidth * 1.12) return;
        const media = eventImage.closest(".tc-event-media");
        if (!media) return;

        media.classList.add("tc-event-media--portrait");
        Object.assign(media.style, {
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          height: "auto",
          minHeight: "0",
          overflow: "visible"
        });
        Object.assign(eventImage.style, {
          display: "block",
          width: "100%",
          height: "auto",
          minHeight: "0",
          maxHeight: "none",
          objectFit: "contain",
          objectPosition: "center"
        });
      };

      if (eventImage.complete && eventImage.naturalWidth) {
        adjustImageFit();
      } else {
        eventImage.addEventListener("load", adjustImageFit, { once: true });
      }
    }
  }

  async function loadUpcomingEvent() {
    try {
      const [data, galleryData] = await Promise.all([
        loadJson("/content/evenements.json"),
        loadJson("/content/galeries.json").catch(() => ({ galeries: [] }))
      ]);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const events = (Array.isArray(data.evenements) ? data.evenements : [])
        .filter((event) => event.date && new Date(event.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      const event = events[0] || null;
      const album = event && (Array.isArray(galleryData.galeries) ? galleryData.galeries : [])
        .find((item) => slugify(item.titre) === slugify(event.titre));
      const photoCount = album && Array.isArray(album.photos) ? album.photos.length : 0;
      renderEvent(event, photoCount);
    } catch (error) {
      console.error("Chargement des événements impossible :", error);
      renderEvent(null);
    }
  }

  function renderNews(articles) {
    const root = $("#tcNewsGrid");
    if (!root) return;

    const sorted = articles
      .filter((article) => article.date && !Number.isNaN(new Date(article.date).getTime()))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3);

    if (!sorted.length) {
      root.innerHTML = '<p class="tc-news-empty">Les prochaines actualités du club seront publiées ici.</p>';
      return;
    }

    root.innerHTML = sorted.map((article, index) => {
      const images = Array.isArray(article.images) ? article.images : (article.image ? [article.image] : []);
      const image = safeImage(images[0]);
      const date = formatDate(article.date, { day: "numeric", month: "long", year: "numeric" });
      const summary = String(article.text || "").replace(/\s+/g, " ").trim();
      const excerpt = summary.length > 145 ? summary.slice(0, 142).trimEnd() + "…" : summary;
      return `
        <article class="tc-news-card">
          ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(article.title || "Actualité Tinchebray Cyclo")}" loading="lazy">` : ""}
          <div class="tc-news-content">
            <p class="tc-news-date">${escapeHtml(date)}</p>
            <h3>${escapeHtml(article.title || "Actualité du club")}</h3>
            <p>${escapeHtml(excerpt)}</p>
            <a class="tc-news-more" href="actualites.html">Toutes les actualités <span aria-hidden="true">→</span></a>
          </div>
        </article>`;
    }).join("");
  }

  async function loadNews() {
    try {
      const data = await loadJson("/content/actus.json");
      renderNews(Array.isArray(data.actus) ? data.actus : []);
    } catch (error) {
      console.error("Chargement des actualités impossible :", error);
      const root = $("#tcNewsGrid");
      if (root) root.innerHTML = '<p class="tc-news-empty">Les actualités ne sont pas disponibles pour le moment.</p>';
    }
  }

  function setYear() {
    const year = $("#tcYear");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupMenu();
    setYear();
    loadUpcomingEvent();
    loadNews();
  });
})();