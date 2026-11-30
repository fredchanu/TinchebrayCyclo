(() => {
  "use strict";

  const safeImage = (value) => {
    const path = String(value || "").trim();
    return path.startsWith("/") && !path.startsWith("//") ? path : "";
  };

  const getValue = (root, path) => path.split(".").reduce((value, key) => value && value[key], root);

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  async function applySiteContent() {
    try {
      const response = await fetch("/content/site.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Impossible de charger les photos du site.");
      const site = await response.json();

      document.querySelectorAll("[data-site-image]").forEach((element) => {
        const path = safeImage(getValue(site, element.dataset.siteImage));
        if (path) element.src = path;
      });

      document.querySelectorAll("[data-site-background]").forEach((element) => {
        const path = safeImage(getValue(site, element.dataset.siteBackground));
        if (!path) return;
        const cssUrl = "url(" + JSON.stringify(path) + ")";
        const property = element.classList.contains("tc-hero") ? "--tc-home-hero-image" : "--tc-page-image";
        element.style.setProperty(property, cssUrl);
      });

      const board = document.querySelector("[data-site-board]");
      if (board) {
        const members = Array.isArray(site.bureau) ? site.bureau : [];
        board.innerHTML = members.length ? members.map((member) => {
          const name = escapeHtml(member.nom || "Membre du bureau");
          const role = escapeHtml(member.fonction || "");
          const photo = safeImage(member.photo);
          return `<article class="tc-board-card">
            ${photo ? `<img src="${escapeHtml(photo)}" alt="${name}" loading="lazy">` : ""}
            <h3>${name}</h3>
            ${role ? `<p>${role}</p>` : ""}
          </article>`;
        }).join("") : '<p class="tc-empty-state">Les membres du bureau seront bientôt présentés ici.</p>';
      }

      const groupPhoto = safeImage(site.photo_benevoles);
      if (board && groupPhoto) {
        const figure = document.createElement("figure");
        figure.className = "tc-volunteers-photo";

        const image = document.createElement("img");
        image.src = groupPhoto;
        image.alt = "Photo de groupe des bénévoles de Tinchebray Cyclo";
        image.loading = "lazy";

        const caption = document.createElement("figcaption");
        caption.textContent = "Les bénévoles du club";

        figure.append(image, caption);
        board.insertAdjacentElement("afterend", figure);
      }

      const socialImage = safeImage(getValue(site, "images.partage"));
      const ogImage = document.querySelector('meta[property="og:image"]');
      if (socialImage && ogImage) ogImage.content = new URL(socialImage, window.location.origin).href;
    } catch (error) {
      console.warn("Les photos personnalisées du site n'ont pas pu être chargées :", error);
    }
  }

  document.addEventListener("DOMContentLoaded", applySiteContent);
})();
