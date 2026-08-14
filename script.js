const CLE_API = "5aeca8718f46c8399a882503c1518a39";
const URL_BASE = "https://api.themoviedb.org/3";
const URL_IMAGE = "https://image.tmdb.org/t/p/w500";
const IMAGE_PLACEHOLDER = "https://via.placeholder.com/300x450?text=Pas+d'affiche";

let listeGenres = [];

async function recupererGenres() {
  const reponse = await fetch(`${URL_BASE}/genre/movie/list?api_key=${CLE_API}&language=fr-FR`);
  const donnees = await reponse.json();
  listeGenres = donnees.genres;
}

function obtenirNomsGenres(ids) {
  return ids
    .map(id => {
      const genre = listeGenres.find(genre => genre.id === id);
      return genre ? genre.name : null;
    })
    .filter(Boolean)
    .join(", ");
}

function afficherChargement(afficher) {
  document.getElementById("chargement").style.display = afficher ? "block" : "none";
}

function afficherErreur(message) {
  document.getElementById("erreur").textContent = message;
}

async function recupererFilmsPopulaires() {
  afficherChargement(true);
  afficherErreur("");
  try {
    const reponse = await fetch(`${URL_BASE}/movie/popular?api_key=${CLE_API}&language=fr-FR`);
    if (!reponse.ok) throw new Error();
    const donnees = await reponse.json();
    afficherFilms(donnees.results, "grilleFilms");
  } catch {
    afficherErreur("Impossible de charger les films. Veuillez réessayer.");
  } finally {
    afficherChargement(false);
  }
}

async function rechercherFilms(requete) {
  if (!requete) {
    recupererFilmsPopulaires();
    return;
  }
  afficherChargement(true);
  afficherErreur("");
  try {
    const reponse = await fetch(`${URL_BASE}/search/movie?api_key=${CLE_API}&language=fr-FR&query=${encodeURIComponent(requete)}`);
    if (!reponse.ok) throw new Error();
    const donnees = await reponse.json();
    afficherFilms(donnees.results, "grilleFilms");
  } catch {
    afficherErreur("Impossible de charger les résultats. Veuillez réessayer.");
  } finally {
    afficherChargement(false);
  }
}

function obtenirCouleurNote(note) {
  if (note > 7) return "vert";
  if (note >= 5) return "orange";
  return "rouge";
}

function obtenirFavoris() {
  return JSON.parse(localStorage.getItem("favoris") || "[]");
}

function estFavori(id) {
  return obtenirFavoris().some(film => film.id === id);
}

function basculerFavori(film) {
  let favoris = obtenirFavoris();
  if (estFavori(film.id)) {
    favoris = favoris.filter(f => f.id !== film.id);
  } else {
    favoris.push(film);
  }
  localStorage.setItem("favoris", JSON.stringify(favoris));
}

function creerCarte(film) {
  const carte = document.createElement("div");
  carte.className = "carte";

  const poster = film.poster_path ? URL_IMAGE + film.poster_path : IMAGE_PLACEHOLDER;
  const note = film.vote_average ? film.vote_average.toFixed(1) : "N/A";

  carte.innerHTML = `
    <img src="${poster}" alt="${film.title}">
    <div class="corpsCarte">
      <button class="btnFavori">${estFavori(film.id) ? "❤️" : "🤍"}</button>
      <h3>${film.title}</h3>
      <p>${film.release_date || "Date inconnue"}</p>
      <span class="note note-${obtenirCouleurNote(film.vote_average)}">${note}</span>
    </div>
  `;

  carte.addEventListener("click", () => ouvrirModale(film));

  const btnFavori = carte.querySelector(".btnFavori");
  btnFavori.addEventListener("click", (e) => {
    e.stopPropagation();
    basculerFavori(film);
    btnFavori.textContent = estFavori(film.id) ? "❤️" : "🤍";
    afficherFavoris();
  });

  return carte;
}

function afficherFilms(films, idConteneur) {
  const conteneur = document.getElementById(idConteneur);
  conteneur.innerHTML = "";
  films.forEach(film => conteneur.appendChild(creerCarte(film)));
}

function afficherFavoris() {
  const favoris = obtenirFavoris();
  afficherFilms(favoris, "grilleFavoris");
  document.getElementById("sectionFavoris").style.display = favoris.length ? "block" : "none";
}

function ouvrirModale(film) {
  document.getElementById("posterModale").src = film.poster_path ? URL_IMAGE + film.poster_path : IMAGE_PLACEHOLDER;
  document.getElementById("titreModale").textContent = film.title;
  document.getElementById("genresModale").textContent = obtenirNomsGenres(film.genre_ids || []);
  document.getElementById("synopsisModale").textContent = film.overview || "Pas de synopsis disponible.";
  document.getElementById("modale").classList.remove("masque");
}

document.getElementById("fermerModale").addEventListener("click", () => {
  document.getElementById("modale").classList.add("masque");
});

document.getElementById("modale").addEventListener("click", (e) => {
  if (e.target.id === "modale") {
    document.getElementById("modale").classList.add("masque");
  }
});

let delaiRecherche;
document.getElementById("champRecherche").addEventListener("input", (e) => {
  clearTimeout(delaiRecherche);
  delaiRecherche = setTimeout(() => rechercherFilms(e.target.value.trim()), 400);
});

async function initialiser() {
  await recupererGenres();
  await recupererFilmsPopulaires();
  afficherFavoris();
}

initialiser();
