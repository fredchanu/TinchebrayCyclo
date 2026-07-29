console.log("✅ rando.js chargé");

// --- Utilitaires ---
const parseISO = s => new Date(s);
const isFutureOrToday = d => {
  const t = new Date(); t.setHours(0,0,0,0);
  const dt = new Date(d); dt.setHours(0,0,0,0);
  return dt >= t;
};

// --- Chargement ---
async function chargerRando() {
  try {
    const res = await fetch('/content/evenements.json', { cache: 'no-store' });
    const data = await res.json();
    const events = data.evenements || [];
    events.sort((a,b) => parseISO(b.date) - parseISO(a.date));

    const prochaine = events.slice().reverse().find(e => isFutureOrToday(e.date)) || events[0];
    const passees = events.filter(e => !isFutureOrToday(e.date));

    afficherRando(prochaine);
    afficherArchives(passees);
  } catch (err) {
    console.error('❌ Erreur chargement événements :', err);
  }
}

// --- Rando courante ---
function afficherRando(e) {
  if (!e) return;

  // HERO
  const h1 = document.querySelector('.hero-content h1');
  const heroP = document.querySelector('.hero-content p');

  if (h1) h1.textContent = e.titre || "La Tinch'Bike";

  if (heroP) {
    heroP.textContent = `Venez découvrir les chemins du Bocage normand lors de la Tinch'Bike à Saint-Cornier-des-Landes le ${new Date(e.date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })}. Une journée placée sous le signe du sport, de la convivialité et de la solidarité avec Octobre Rose.`;
  }

  // INFOS PRATIQUES
  const infos = document.getElementById('infos-rando');

  if (infos) {
    infos.innerHTML = `
      <h2>${e.titre}</h2>

      <p><strong>📅 Date :</strong> ${new Date(e.date).toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      })}</p>

      <p><strong>📍 Départ :</strong> Salle des fêtes de Saint-Cornier-des-Landes</p>

      <p><strong>🕢 Horaires :</strong> Accueil et départ de 7h30 à 9h30</p>

      <hr>

      <h3>🚵 Au programme</h3>

      <ul>
        <li><strong>🚴 VTT :</strong> 4 parcours de 19, 21, 24 et 32 km.</li>
        <li><strong>🚲 Route :</strong> 2 parcours avec variantes de 27 à 39 km.</li>
        <li><strong>🥾 Marche :</strong> circuit de 10 km.</li>
      </ul>

      <hr>

      <h3>✨ Sur place</h3>

      <ul>
        <li>🥪 Ravitaillement central accessible à tous les participants.</li>
        <li>☕ Café d'accueil.</li>
        <li>🚿 Station de lavage vélo à l'arrivée.</li>
        <li>🚗 Parking à proximité du départ.</li>
      </ul>

      <hr>

      <h3>🎀 Nouveauté 2026</h3>

      <p>
        Cette année, la Tinch'Bike soutient <strong>Octobre Rose</strong>.
        Une partie des bénéfices sera reversée à l'association et
        chaque participante recevra un tee-shirt Octobre Rose offert
        (dans la limite des stocks disponibles).
      </p>

      <hr>

      <h3>💶 Tarifs</h3>

      <ul>
        <li>🚴 VTT / Route : <strong>5 € licenciés</strong></li>
        <li>🚴 VTT / Route : <strong>8 € non licenciés</strong></li>
        <li>🥾 Marche : <strong>3 €</strong></li>
        <li>👦 Moins de 18 ans : <strong>Gratuit</strong></li>
      </ul>

      <hr>

      <p>
        <strong>📝 Inscriptions :</strong><br>
        En ligne via HelloAsso ou directement sur place le jour de la randonnée.
      </p>

      <div class="cta-center" style="margin-top:2rem;">
        ${
          e.lien
            ? `<a href="${e.lien}" target="_blank" rel="noopener noreferrer" class="cta">🚴 Je m'inscris en ligne</a>`
            : `<p>Les inscriptions ouvriront prochainement.</p>`
        }
      </div>
    `;
  }

  // FLYER
  const flyer = document.querySelector('.flyer-img');

  if (flyer && e.image) {
    flyer.src = e.image;
    flyer.alt = `Flyer ${e.titre}`;
  }
}
  // FLYER
  const flyer = document.querySelector('.flyer-img');
  if (flyer && e.image) {
    flyer.src = e.image;
    flyer.alt = `Flyer ${e.titre}`;
  }
}

// --- ARCHIVES (anciennes randos + lien Facebook) ---
function afficherArchives() {
  const cont = document.getElementById('archives-container');
  if (!cont) return;

  cont.innerHTML = `
    <h2>Retour en images</h2>
    <p>Revivez la Tinch'Bike 2025 en photos 👇</p>

    <div class="fb-post-wrapper" style="display:flex; justify-content:center; margin-top:1rem;">
      <iframe 
        src="https://www.facebook.com/plugins/post.php?href=https%3A%2F%2Fwww.facebook.com%2Fpermalink.php%3Fstory_fbid%3Dpfbid034hvzQYZAfSSVdVQNeAem8JLLLvXksVuUJdQRB7HhNiJcVmEFHjXgyrnemNkw9fo4l%26id%3D61566866396848&show_text=true&width=500"
        width="500" 
        height="759"
        style="border:none;overflow:hidden;max-width:100%;"
        scrolling="no" 
        frameborder="0" 
        allowfullscreen="true"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share">
      </iframe>
    </div>

    <p style="text-align:center; margin-top:1rem;">
      📸 Retrouvez toutes les photos sur 
      <a href="https://www.facebook.com/profile.php?id=61566866396848" 
         target="_blank" rel="noopener noreferrer"
         style="color:#f7c200; font-weight:600; text-decoration:none;">
         notre page Facebook
      </a>.
    </p>
  `;
}


document.addEventListener('DOMContentLoaded', chargerRando);
