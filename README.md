# FaceLike

Réseau social web dynamique développé avec **JavaScript (Vanilla)**, **Node.js**, **Express**, **MySQL** et **Socket.IO**, conformément au cahier des charges fourni.

## Fonctionnalités implémentées

- **Comptes utilisateurs** : inscription, connexion (bcrypt + session), déconnexion, gestion du profil (nom, bio, photo)
- **Publications** : créer / modifier / supprimer, texte + image, fil d'actualité (soi + amis)
- **Interactions sociales** : j'aime (like/unlike), commentaires (ajout/suppression), partage du lien
- **Amis** : envoyer / accepter / refuser une demande, retirer un ami, liste des amis
- **Messagerie instantanée** : chat privé en temps réel via Socket.IO, indicateur "en train d'écrire", indicateur en ligne
- **Notifications temps réel** : likes, commentaires, demandes d'amis, messages
- **Recherche** : utilisateurs et publications
- **Administration** : statistiques, gestion des utilisateurs (suspendre/supprimer), gestion des publications

## Stack technique

| Couche       | Technologie                          |
|--------------|---------------------------------------|
| Frontend     | HTML5, CSS3, JavaScript Vanilla (aucun framework) |
| Backend      | Node.js, Express.js (architecture MVC) |
| Base de données | MySQL (via `mysql2`)              |
| Temps réel   | Socket.IO                             |
| Sécurité     | bcrypt, express-session               |
| Upload       | multer                                |

## Architecture du projet

```
facelike/
├── app.js                  # point d'entrée
├── config/db.js            # pool de connexion MySQL
├── controllers/            # logique métier (1 fichier par ressource)
├── models/                 # accès aux données (SQL)
├── routes/                 # routes Express (API REST)
├── middleware/              # auth, upload, gestion d'erreurs
├── sockets/index.js        # chat + notifications temps réel
├── database/schema.sql     # script SQL complet (tables + index)
├── database/init.js        # script d'initialisation (npm run initdb)
└── public/                 # frontend statique (HTML/CSS/JS vanilla)
    ├── css/style.css
    ├── js/                 # api.js, auth.js, main.js, feed.js, profile.js, messages.js, admin.js
    ├── index.html / login.html / register.html / profile.html / messages.html / admin.html
    └── uploads/            # images uploadées (photos de profil, publications)
```

## Installation

### 1. Prérequis
- Node.js >= 18
- Un serveur MySQL (ou MariaDB) accessible

### 2. Installer les dépendances
```bash
cd facelike
npm install
```

### 3. Configurer l'environnement
Copiez `.env.example` en `.env` et renseignez vos identifiants MySQL :
```bash
cp .env.example .env
```
```
PORT=3000
SESSION_SECRET=une_valeur_secrete_aleatoire
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=facelike
```

### 4. Créer la base de données
Deux options :
```bash
# Option A : via npm (recommandé)
npm run initdb

# Option B : manuellement
mysql -u root -p < database/schema.sql
```
Cela crée la base `facelike`, les 7 tables (`users`, `posts`, `comments`, `likes`, `friends`, `messages`, `notifications`), les index (dont les index FULLTEXT pour la recherche), et un **compte administrateur par défaut** :
- Email : `admin@facelike.com`
- Mot de passe : `Admin@123`

## 🚀 Démarrer l'application

### Utilisation quotidienne (à chaque lancement)

1. Ouvrez un terminal.
2. Placez-vous à la racine du projet, par exemple :
   ```powershell
   cd D:\APPFACELIKE
   ```
3. Lancez le serveur avec une seule commande :
   ```bash
   npm start
   ```

✅ Si tout se passe bien, vous verrez s'afficher :
```
Connexion a MySQL etablie.
FaceLike demarre sur http://localhost:3000
```

Ouvrez ensuite votre navigateur à l'adresse : **http://localhost:3000**

### ⚙️ Fonctionnement automatique de `npm start`

La commande `npm start` effectue automatiquement deux actions, dans l'ordre :

1. **Vérification et libération du port 3000** — si une ancienne instance du serveur tourne encore en arrière-plan (par exemple après une fermeture non propre du terminal), le script détecte le processus concerné et l'arrête automatiquement. Aucune action manuelle n'est nécessaire.
2. **Démarrage du serveur** de l'application FaceLike.

Ce comportement est assuré par un petit script (`kill-port.js`) exécuté automatiquement avant `start` (via le hook npm `prestart`), afin d'éviter l'erreur classique suivante :
```
Error: listen EADDRINUSE: address already in use :::3000
```

Si ce message apparaît malgré tout, **il suffit de relancer `npm start`** une seconde fois.

### Mode développement (rechargement automatique)
```bash
npm run dev
```

### 🛑 Arrêter l'application

Dans le terminal où l'application tourne, appuyez sur :
```
Ctrl + C
```

### 6. Exécuter les tests de validation
```bash
npm test
```

## Utilisation

1. Créez un compte via `/register.html` (ou connectez-vous avec le compte admin ci-dessus)
2. Publiez du contenu, ajoutez des amis, discutez en temps réel
3. Le compte admin donne accès au tableau de bord `/admin.html` (lien visible dans la barre latérale)

## Notes techniques

- **Architecture MVC** stricte : `routes` → `controllers` → `models`, avec `config/db.js` comme unique point d'accès à MySQL (pool de connexions).
- **Sécurité** : mots de passe hashés avec bcrypt (10 rounds), sessions côté serveur (`express-session`), requêtes SQL paramétrées (protection contre les injections SQL), validation des formulaires côté serveur.
- **Temps réel** : Socket.IO partage la session Express (`io.engine.use(sessionMiddleware)`) pour identifier l'utilisateur connecté sur chaque socket ; chaque utilisateur rejoint une room `user:<id>` utilisée pour cibler messages et notifications.
- **Frontend** : aucune dépendance, uniquement HTML/CSS/JS natifs consommant l'API REST (`/api/...`) et le canal Socket.IO, conformément à la contrainte "JavaScript Vanilla côté frontend".
- **Responsive** : mise en page en grille avec points de rupture pour mobile (`public/css/style.css`).

## Diagrammes Merise

Le cahier des charges demande également un diagramme de cas d'utilisation, un diagramme de classes, un diagramme de séquence et un diagramme d'activité — livrables de documentation à réaliser séparément (non générés automatiquement par le code), à produire par exemple avec un outil comme draw.io ou tout autre outil Merise en s'appuyant sur les entités de `database/schema.sql` et les routes listées dans `routes/`.