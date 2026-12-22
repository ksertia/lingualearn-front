# LinguaLearn Front — TiBi

Application frontend Nuxt 4 / Vue 3 de la plateforme TiBi LinguaLearn. Elle fournit les espaces public, apprenant, formateur, gestionnaire de plateforme et administrateur.

## Stack technique

- Nuxt 4.4
- Vue 3 avec Composition API
- Vue Router (routage fichier de Nuxt)
- Pinia pour l'état applicatif
- Tailwind CSS 4 via Vite
- `$fetch` / API service centralisé
- Quill pour l'édition de contenu riche
- Chart.js / nuxt-charts pour les tableaux de bord
- Vitest, Vue Test Utils, Happy DOM et MSW pour les tests
- socket.io-client (dépendance disponible pour les évolutions temps réel)

## Prérequis

- Node.js recommandé : 20 ou supérieur
- npm
- Accès à l'API Tibi

## Installation

```bash
npm install
```

Pour utiliser le proxy same-origin, configurer la cible API dans un fichier `.env` local :

```dotenv
PORT=3200
NUXT_PUBLIC_API_BASE=/api
NUXT_PUBLIC_DISCOVER_API_BASE=
API_PROXY_TARGET=http://api-host:port
```

Les services ajoutent le préfixe `/v1` à `NUXT_PUBLIC_API_BASE`; la valeur locale `/api` produit donc des appels `/api/v1/...`. Le proxy same-origin n'est activé que lorsque `API_PROXY_TARGET` est renseigné. Une URL absolue HTTP peut provoquer des problèmes Mixed Content depuis une application HTTPS.

## Démarrage

```bash
npm run dev
```

Application disponible par défaut sur `http://localhost:3200` (port configurable avec `PORT`).

```bash
npm run build
npm run preview
```

## Scripts disponibles

| Commande | Rôle |
|---|---|
| `npm run dev` | Lance le serveur de développement Nuxt |
| `npm run build` | Génère le build de production |
| `npm run generate` | Génère le site statique |
| `npm run preview` | Prévisualise le build |
| `npm run test` | Exécute les tests Vitest existants |
| `npm run test:watch` | Lance Vitest en mode surveillance |
| `npm run typecheck` | Vérifie les types Vue et TypeScript |
| `npm run check` | Exécute le contrôle TypeScript, les tests et le build |

## Architecture

```text
app/
├── components/       Composants réutilisables par domaine
├── layouts/          Gabarits admin, gestionnaire, formateur, apprenant...
├── pages/            Routes basées sur les fichiers
├── services/api/     Transport HTTP et endpoints par domaine
├── services/demo/   Adaptateurs de données de démonstration
├── stores/           Stores Pinia
├── types/            Contrats TypeScript
└── assets/css/       Styles globaux
```

### Couche API

`app/services/api/core.ts` contient le transport HTTP commun. Les endpoints sont répartis par domaine dans `app/services/api/` (utilisateurs, curriculum, contenus, apprentissage, découverte et plateforme). `app/services/api.ts` conserve une façade compatible pour les stores existants et crée un client par contexte Nuxt pour éviter de partager un token mutable entre requêtes SSR. Le client :

- utilise une instance `$fetch.create` avec URL de base runtime ;
- ajoute automatiquement le JWT dans l'en-tête `Authorization: Bearer ...` ;
- lit le token du store ou du cookie `token` ;
- affiche éventuellement la modale de session expirée sur 401, hors certains endpoints temps réel.

Le proxy Nuxt redirige `/api/v1/**` vers `API_PROXY_TARGET`. Aucune cible n'est définie par défaut : la variable doit être configurée pour activer le proxy. Cela évite les appels Mixed Content depuis un frontend HTTPS.

Les données d'exemple vivent sous `app/data/demo/`; les stores apprenant et signalements utilisent des adaptateurs en mémoire sous `app/services/demo/`. Leurs écrans affichent une mention « données de démonstration » et les mutations ne sont pas envoyées à l'API.

Les briques UI partagées sont regroupées sous `app/components/ui/` (états, pagination, confirmations, notifications et indication de démonstration). Les panneaux complexes sont découpés en composants de rendu dédiés, par exemple `ContentDetailsDrawer` et `ContentPathsSteps`.

La liste gestionnaire des contenus envoie `page`, `limit`, recherche, filtres et tri à `GET /v1/contents`. Le backend doit appliquer ces paramètres et renvoyer ses métadonnées de pagination pour que la recherche porte sur tout le catalogue.

Documentation API backend : https://api.tibi.sahelys.com/api-docs/

## Espaces et rôles

Après connexion, `dashboardRoute` dans `authStore` redirige selon `accountType` :

| Rôle | Espace |
|---|---|
| `admin` | `/admin/dashboard` |
| `plateform_manager` | `/gestionnaire/dashboard` |
| `teacher` | `/module-formateur` |
| `learner` | `/apprenant/dashboard` |
| `sub_account_learner` | `/apprenant/dashboard` |

### Public

- `/` : page d'accueil publique ;
- `/connexion` : connexion et inscription.

### Administrateur

- `/admin/dashboard` : tableau de bord ;
- `/admin/users` : gestion des utilisateurs ;
- `/admin/messages` : conversations avec les utilisateurs ;
- `/admin/notifications` : envoi et gestion des notifications ;
- `/admin/profil` : profil administrateur ;
- `/admin/settings` : paramètres plateforme.

### Gestionnaire de plateforme

- `/gestionnaire/dashboard` : tableau de bord ;
- `/gestionnaire` : sélection/langues ;
- `/gestionnaire/contenus` : gestion des contenus ;
- `/gestionnaire/discovery` : découverte ;
- `/gestionnaire/formateurs` : formateurs ;
- `/gestionnaire/formateurs/[id]` : détail formateur ;
- `/gestionnaire/signalements` : signalements ;
- `/gestionnaire/School` : établissements.

### Formateur

- `/module-formateur` : choix d'une langue ;
- `/module-formateur/niveaux/[id]` : niveaux d'une langue ;
- `/module-formateur/themes/[levelId]` : thèmes d'un niveau ;
- `/module-formateur/sous-themes/[themeId]` : sous-thèmes d'un thème ;
- `/module-formateur/contents/[subThemeId]` : contenus d'un sous-thème ;
- `/module-formateur/learner` : apprenants associés.

La hiérarchie de formation utilisée par l'application est :

```text
Langue → Niveau → Thème → Sous-thème → Contenu
```

### Apprenant

- `/apprenant/dashboard` : tableau de bord ;
- `/apprenant/parcours` : parcours ;
- `/apprenant/parcours/[id]` : détail d'un parcours ;
- `/apprenant/lecon/[id]` : leçon ;
- `/apprenant/quiz/[id]` : quiz ;
- `/apprenant/badges` : badges ;
- `/apprenant/profil` : profil.

## Services et stores principaux

Quelques domaines majeurs :

| Domaine | Stores/services principaux |
|---|---|
| Authentification | `authStore`, `sessionStore` |
| Utilisateurs | `userStore` |
| Langues/niveaux | `languageStore`, `levelStore` |
| Thèmes | `themeStore`, `subThemeStore`, `contentStore` |
| Parcours/apprentissage | `parcoursStore`, `progressionStore`, `courseStore`, `stepStore`, `quizStore`, `exerciseStore` |
| Messages | `messageStore` |
| Notifications | `notificationStore` |
| Paramètres | `appSettingsStore` |
| Tableau de bord | `dashboardStore`, `gestionnaireDashboardStore` |
| Découverte | `discoveryStore` |
| Signalements | `signalementStore` |

Les stores utilisent généralement `app/services/api.ts` et exposent l'état, les erreurs de chargement et les actions métier aux composants/pages.

## Authentification

Le token JWT est stocké dans le cookie `token` (durée configurée à deux jours côté store) et peut aussi être conservé dans le document pour l'intégration navigateur. À la connexion :

1. l'application appelle le service d'authentification ;
2. le token d'accès est enregistré ;
3. `/me` (ou l'équivalent de profil connecté) est appelé ;
4. l'utilisateur est placé dans le store ;
5. la redirection dépend de `accountType`.

`initAuth()` restaure l'utilisateur depuis le token au démarrage.

## API AppSettings

La page `/admin/settings` utilise notamment :

- `GET /api/v1/admin/settings` ;
- `GET /api/v1/admin/settings/{key}` ;
- `PATCH /api/v1/admin/settings/{key}` avec `{ "value": "..." }`.

L'endpoint de modification manuel du trial est conservé séparément dans l'application et n'est pas assimilé aux trois opérations précédentes.

## Notifications

Les principaux endpoints utilisés sont :

- `POST /api/v1/notifications` ;
- `GET /api/v1/notifications/user/{userId}` ;
- `PUT /api/v1/notifications/user/{userId}/read-all` ;
- `PUT /api/v1/notifications/{id}/read` ;
- `DELETE /api/v1/notifications/{id}` ;
- `DELETE /api/v1/notifications/user/{userId}`.

## Messages

Les principaux endpoints utilisés sont :

- `POST /api/v1/messages-ws` ;
- `GET /api/v1/messages-ws/conversations` ;
- `GET /api/v1/messages-ws/unread-count` ;
- `GET /api/v1/messages-ws/conversation?userA=...&userB=...&page=...&limit=...` ;
- `PUT /api/v1/messages-ws/read` ;
- `DELETE /api/v1/messages-ws/{id}`.

Les réponses peuvent être enveloppées par l'API; les stores contiennent des normalisations pour les formats courants afin d'extraire listes, compteurs et pagination.

## Qualité et validation

Commandes de validation disponibles :

```bash
npm run build
npm run typecheck
npm run test
npm run check
```

GitHub Actions lance `npm run check` sur les pushes et les pull requests. Les tests Vitest sont regroupés dans `app/tests`.

## Structure des pages

Nuxt crée les routes à partir de `app/pages`. Les segments dynamiques utilisent la convention `[id].vue`.

Exemples :

- `app/pages/admin/messages.vue` → `/admin/messages` ;
- `app/pages/apprenant/parcours/[id].vue` → `/apprenant/parcours/:id` ;
- `app/pages/module-formateur/themes/[id].vue` → `/module-formateur/themes/:id`.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | Port du serveur Nuxt |
| `NUXT_PUBLIC_API_BASE` | Base API publique côté frontend |
| `NUXT_PUBLIC_DISCOVER_API_BASE` | Base API découverte |
| `API_PROXY_TARGET` | Cible HTTP(S) du proxy Nuxt |
| `API_SECRET` | Secret serveur Nuxt, ne pas exposer côté navigateur |

Ne pas committer les secrets ou fichiers `.env` locaux. `.env` est ignoré par Git dans ce dépôt.

## Workflow Git recommandé

```bash
git switch -c feat/<nom-court>
# développement
git add <fichiers>
git commit -m "feat: description"
git push -u origin feat/<nom-court>
```

Avant une intégration longue ou un push, récupérer les changements distants :

```bash
git fetch origin
git status
git rebase origin/main
```

Ne pas écraser des changements locaux ou distants sans revue des conflits.

## Dépannage

### Mixed Content

Si l'application HTTPS appelle une API HTTP, utiliser le proxy same-origin et vérifier `API_PROXY_TARGET`, plutôt qu'une URL HTTP publique.

### Erreur CORS

Vérifier d'abord le proxy Nuxt. Si les appels restent directs, confirmer que le backend autorise l'origine du frontend.

### 401 / session expirée

Vérifier la présence du cookie `token`, son expiration et l'ajout du Bearer JWT par `ApiService`.

### Page vide ou données absentes

- vérifier la base API ;
- contrôler l'onglet Réseau ;
- vérifier la forme réelle de la réponse (tableau, `data`, `items`, `messages`, `notifications`) ;
- consulter les erreurs des stores correspondants.
