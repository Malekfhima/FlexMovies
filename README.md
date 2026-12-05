# 🎬 MovieFlix — React 19 + Next.js + Supabase

Plateforme de streaming premium. Architecture moderne **React (SPA) + Next.js (API REST) + Supabase (PostgreSQL)**.

## 🚀 Démarrage rapide

**Windows** : double-cliquez sur `start.bat` — ou :

```bash
# Terminal 1 — API Next.js (port 3000)
cd backend
cp .env.example .env.local        # renseigner Supabase URL + service role key + JWT_SECRET
npm install
npm run dev

# Terminal 2 — Frontend React (port 5173)
cd frontend
npm install
npm run dev
```

> Schéma Supabase : exécutez `backend/supabase/schema.sql` dans l'éditeur SQL de votre projet Supabase.

> `start.sh` fait la même chose sur macOS/Linux/Git Bash.

## 🏗️ Architecture

```
flex/
├── backend/            → API Laravel 13 (MySQL, Sanctum)
│   ├── app/Http/Controllers/Api/   → Auth, films, avis, watchlist, favoris, profil, admin
│   ├── app/Models/                 → User, Movie, Genre, Review, Favorite, Watchlist
│   ├── database/migrations/        → schéma complet (10 tables)
│   └── routes/api.php              → ~30 endpoints REST
├── frontend/           → SPA React 19 (Vite 8, Router 7, Axios, Recharts)
│   └── src/
│       ├── api/            → client Axios (tokens, intercepteurs 401)
│       ├── components/     → Navbar, MovieCard, Modal, Toasts, SearchOverlay…
│       ├── context/        → AuthContext, ToastContext
│       ├── pages/          → Accueil, Films, Détail, Watchlist, Favoris, Profil, Auth
│       │   └── admin/      → Dashboard, Films CRUD, Utilisateurs, Statistiques
│       ├── styles/         → design system premium (thème sombre, glassmorphism)
│       └── utils/          → formatage dates/nombres
├── tools/              → binaires locaux (composer.phar)
├── start.bat / start.sh → scripts de démarrage
└── README.md
```

## 🔑 Comptes

La base démarre **vide** (aucun seeder). Créez votre premier compte via
`/inscription` — il reçoit le rôle `spectateur`.

**Créer un compte administrateur** (depuis `backend/`) :

```bash
php artisan tinker --execute="App\Models\User::updateOrCreate(
    ['username' => 'admin'],
    ['email' => 'admin@movieflex.com', 'password' => Hash::make('admin123'), 'role' => 'admin']
);"
```

→ connectez-vous avec `admin` / `admin123` : le lien **Admin** apparaît dans la
barre de navigation (ou via le menu avatar → Panneau admin).

## 📡 API (résumé)

- **Auth** : `POST /api/register` · `POST /api/login` · `POST /api/logout` · `GET /api/me`
- **Films** : `GET /api/movies` (recherche `q`, filtres `genre`/`year`, tri `sort`, pagination) ·
  `GET /api/movies/featured` · `GET /api/movies/latest` · `GET /api/movies/{id}`
- **Genres** : `GET /api/genres`
- **Avis** : `GET/POST /api/movies/{id}/reviews` · `DELETE /api/reviews/{id}`
- **Watchlist** : `GET /api/watchlist` · `POST /api/watchlist/{movie}/toggle|watched`
- **Favoris** : `GET /api/favorites` · `POST /api/favorites/{movie}/toggle`
- **Profil** : `GET/PUT /api/profile`
- **Admin** (`Bearer` + rôle `admin`) : `/api/admin/stats`, `/api/admin/analytics`,
  CRUD `/api/admin/movies`, CRUD `/api/admin/users`

## ✨ Fonctionnalités

- **Public** : accueil avec héro cinématographique, rangées « À la une » / « Dernières
  sorties », recherche instantanée (Ctrl+K), filtres par genre/année/tri, pages détail
  avec bande-annonce intégrée et films similaires.
- **Membre** : watchlist (marquer vu/à voir), favoris, avis avec notation 1–5 étoiles,
  profil éditable avec avatar.
- **Admin** : tableau de bord avec indicateurs, CRUD films (upload d'affiches), gestion
  des utilisateurs (rôles, activation), statistiques avancées avec graphiques (Recharts).
- **Design premium** : thème sombre « cinéma », glassmorphism, dégradés, micro-interactions,
  skeletons de chargement, toasts, 100 % responsive.

## 🛠️ Stack

Laravel 13 · Sanctum · MySQL · React 19 · Vite 8 · React Router 7 · Axios · Lucide · Recharts
