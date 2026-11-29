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

  const photoPath = (value) => {
    if (typeof value === "string") return safeImage(value);
    if (value && typeof value === "object") return safeImage(value.photo || value.image || value.src);
    return "";
  };

  const slugify = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric", month: "long", year: "numeric"
    }).format(date);
  };

  let currentEvent = null;
  let photos = [];
  let activeIndex = 0;
  let lastFocusedElement = null;
  let pointerStartX = null;
  let dragged = false;

  const listSection = $("#tcGalleryList");
  const detailSection = $("#tcGalleryDetail");
  const albumGrid = $("#tcGalleryAlbums");
  const stage = $("#tcCoverflowStage");
  const lightbox = $("#tcGalleryLightbox");
  const lightboxImage = $("#tcLightboxImage");
  const lightboxCaption = $("#tcLightboxCaption");

  function eventPhotos(event) {
    return (Array.isArray(event.photos) ? event.photos : [])
      .map(photoPath)
      .filter(Boolean);
  }

  function albumCard(event) {
    const images = eventPhotos(event);
    const cover = safeImage(event.image) || images[0];
    const title = event.titre || "Album du club";
    const slug = slugify(title);
    const date = formatDate(event.date);
    return `<article class="tc-gallery-album-card">
      <a href="galerie.html?event=${encodeURIComponent(slug)}" aria-label="Ouvrir l'album ${escapeHtml(title)}">
        <div class="tc-gallery-album-cover">
          <img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" loading="lazy">
          <span class="tc-gallery-photo-count">${images.length} photos <span aria-hidden="true">↗</span></span>
          <span class="tc-gallery-album-open">Voir l'album</span>
        </div>
        <div class="tc-gallery-album-info">
          <time>${escapeHtml(date)}</time>
          <h3>${escapeHtml(title)}</h3>
          <span>Découvrir les photos <span aria-hidden="true">→</span></span>
        </div>
      </a>
    </article>`;
  }

  function renderAlbumList(events) {
    const albums = events
      .filter((event) => eventPhotos(event).length > 0)
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    if (!albums.length) {
      albumGrid.innerHTML = `<div class="tc-gallery-empty">
        <span class="tc-gallery-empty-mark" aria-hidden="true">TC</span>
        <h3>Les albums arrivent bientôt.</h3>
        <p>Les photos seront ajoutées ici au fil des événements du club.</p>
      </div>`;
      return;
    }
    albumGrid.innerHTML = albums.map(albumCard).join("");
  }

  function setPhoto(index) {
    activeIndex = Math.max(0, Math.min(index, photos.length - 1));
    renderCoverflow();
    if (!lightbox.hidden) renderLightbox();
  }

  function renderCoverflow() {
    if (!stage || !photos.length) return;
    stage.innerHTML = "";

    for (let offset = -2; offset <= 2; offset += 1) {
      const index = activeIndex + offset;
      if (index < 0 || index >= photos.length) continue;

      const distance = Math.abs(offset);
      const scale = distance === 0 ? 1 : distance === 1 ? 0.82 : 0.68;
      const opacity = distance === 0 ? 1 : distance === 1 ? 0.88 : 0.48;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tc-coverflow-card" + (offset === 0 ? " is-active" : "");
      button.setAttribute("aria-label", offset === 0
        ? `Agrandir la photo ${index + 1} sur ${photos.length}`
        : `Afficher la photo ${index + 1} sur ${photos.length}`);
      button.setAttribute("aria-current", offset === 0 ? "true" : "false");
      button.style.transform = `translate(-50%, -50%) translateX(${offset * 78}%) rotateY(${-offset * 38}deg) scale(${scale})`;
      button.style.opacity = String(opacity);
      button.style.zIndex = String(10 - distance);
      button.style.filter = offset === 0 ? "brightness(1)" : "brightness(.68) saturate(.82)";

      const image = document.createElement("img");
      image.src = photos[index];
      image.alt = `Photo ${index + 1} de ${currentEvent.titre || "l'album"}`;
      image.loading = distance <= 1 ? "eager" : "lazy";
      image.draggable = false;
      button.append(image);

      button.addEventListener("click", () => {
        if (dragged) {
          dragged = false;
          return;
        }
        if (index === activeIndex) openLightbox();
        else setPhoto(index);
      });
      stage.append(button);
    }

    const current = $("#tcGalleryCurrent");
    const count = $("#tcGalleryCount");
    const total = $("#tcGalleryTotal");
    const progress = $("#tcGalleryProgress");
    const prev = $("#tcGalleryPrev");
    const next = $("#tcGalleryNext");
    const formatted = (number) => String(number).padStart(2, "0");

    if (current) current.textContent = formatted(activeIndex + 1);
    if (count) count.textContent = formatted(photos.length);
    if (total) total.textContent = String(photos.length);
    if (progress) progress.style.width = `${((activeIndex + 1) / photos.length) * 100}%`;
    if (prev) prev.disabled = activeIndex === 0;
    if (next) next.disabled = activeIndex === photos.length - 1;
  }

  function renderLightbox() {
    if (!photos.length) return;
    lightboxImage.src = photos[activeIndex];
    lightboxImage.alt = `Photo ${activeIndex + 1} de ${currentEvent.titre || "l'album"}`;
    lightboxCaption.textContent = `${currentEvent.titre || "Album du club"} · Photo ${activeIndex + 1} sur ${photos.length}`;
    $("#tcLightboxPrev").disabled = activeIndex === 0;
    $("#tcLightboxNext").disabled = activeIndex === photos.length - 1;
  }

  function openLightbox() {
    if (!lightbox || !photos.length) return;
    lastFocusedElement = document.activeElement;
    lightbox.hidden = false;
    document.body.classList.add("tc-lightbox-open");
    renderLightbox();
    $("#tcLightboxClose").focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("tc-lightbox-open");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
  }

  function renderAlbum(event) {
    currentEvent = event;
    photos = eventPhotos(event);
    if (!photos.length) {
      albumGrid.innerHTML = '<p class="tc-empty-state">Cet album ne contient pas encore de photos.</p>';
      return;
    }

    activeIndex = 0;
    const title = event.titre || "Album photo";
    const description = event.description || "Retrouvez les photos de cet événement de Tinchebray Cyclo.";
    $("#tcGalleryPageTitle").textContent = title;
    $("#tcGalleryPageIntro").textContent = description;
    $("#tcGalleryBreadcrumb").textContent = title;
    $("#tcGalleryAlbumTitle").textContent = title;
    $("#tcGalleryAlbumDescription").textContent = description;
    document.title = `${title} | Galerie photos — Tinchebray Cyclo`;

    const hero = $(".tc-page-hero");
    const cover = safeImage(event.image) || photos[0];
    if (hero && cover) hero.style.setProperty("--tc-page-image", `url("${cover.replace(/["\\]/g, "")}")`);

    listSection.hidden = true;
    detailSection.hidden = false;
    renderCoverflow();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showMessage(message) {
    if (albumGrid) albumGrid.innerHTML = `<div class="tc-gallery-empty"><h3>Album indisponible</h3><p>${escapeHtml(message)}</p><a class="tc-button tc-button--light" href="galerie.html">Retour aux albums</a></div>`;
  }

  async function init() {
    if (!albumGrid || !listSection || !detailSection) return;
    try {
      const response = await fetch("/content/evenements.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Impossible de charger les événements.");
      const data = await response.json();
      const events = Array.isArray(data.evenements) ? data.evenements : [];
      const requestedSlug = new URLSearchParams(window.location.search).get("event");

      if (requestedSlug) {
        const event = events.find((item) => slugify(item.titre) === requestedSlug);
        if (!event) {
          showMessage("L'événement demandé n'a pas été trouvé.");
          return;
        }
        renderAlbum(event);
      } else {
        renderAlbumList(events);
      }
    } catch (error) {
      console.error(error);
      showMessage("Les albums ne sont pas disponibles pour le moment.");
    }
  }

  $("#tcGalleryPrev")?.addEventListener("click", () => setPhoto(activeIndex - 1));
  $("#tcGalleryNext")?.addEventListener("click", () => setPhoto(activeIndex + 1));
  $("#tcGalleryOpen")?.addEventListener("click", openLightbox);
  $("#tcLightboxClose")?.addEventListener("click", closeLightbox);
  $("#tcLightboxPrev")?.addEventListener("click", () => setPhoto(activeIndex - 1));
  $("#tcLightboxNext")?.addEventListener("click", () => setPhoto(activeIndex + 1));

  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  window.addEventListener("keydown", (event) => {
    if (!lightbox || lightbox.hidden) {
      if (detailSection && !detailSection.hidden && event.key === "ArrowLeft") setPhoto(activeIndex - 1);
      if (detailSection && !detailSection.hidden && event.key === "ArrowRight") setPhoto(activeIndex + 1);
      return;
    }
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") setPhoto(activeIndex - 1);
    if (event.key === "ArrowRight") setPhoto(activeIndex + 1);
  });

  stage?.addEventListener("pointerdown", (event) => {
    pointerStartX = event.clientX;
    dragged = false;
  });
  stage?.addEventListener("pointerup", (event) => {
    if (pointerStartX === null) return;
    const delta = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(delta) < 48) return;
    dragged = true;
    setPhoto(activeIndex + (delta < 0 ? 1 : -1));
    window.setTimeout(() => { dragged = false; }, 0);
  });
  stage?.addEventListener("pointercancel", () => { pointerStartX = null; });

  document.addEventListener("DOMContentLoaded", init);
})();
