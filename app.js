// app.js
// FaceLike - Point d'entree de l'application

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const { testConnection } = require('./config/db');
const { validateEnv } = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { requireLoginPage } = require('./middleware/authMiddleware');
const initSockets = require('./sockets/index');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const likeRoutes = require('./routes/likeRoutes');
const friendRoutes = require('./routes/friendRoutes');
const friendGroupRoutes = require('./routes/friendGroupRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const marketplaceRoutes = require('./routes/marketplaceRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// ---------- Middlewares generaux ----------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || 'facelike_secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 jours
    httpOnly: true
  }
});
app.use(sessionMiddleware);

// ---------- Fichiers statiques (frontend vanilla JS/HTML/CSS) ----------
app.use(express.static(path.join(__dirname, 'public')));

// Pages HTML protegees : redirige vers login si non connecte
app.get(['/index.html', '/'], requireLoginPage, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/admin.html', requireLoginPage, (req, res, next) => {
  if (!req.session.user.is_admin) return res.redirect('/index.html');
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ---------- Routes API (REST) ----------
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/friend-groups', friendGroupRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/marketplace', marketplaceRoutes);

// ---------- Socket.IO (temps reel) ----------
const socketHelpers = initSockets(io, sessionMiddleware);
app.set('notify', socketHelpers.notify);
app.set('emitToUser', socketHelpers.emitToUser);
app.set('isOnline', socketHelpers.isOnline);

// ---------- Gestion des erreurs ----------
app.use('/api', notFoundHandler);
app.use(errorHandler);

// ---------- Demarrage du serveur ----------
async function start() {
  const envErrors = validateEnv();
  if (envErrors.length > 0) {
    console.warn('Configuration d’environnement incomplète :');
    envErrors.forEach((message) => console.warn(`- ${message}`));
    console.warn('Créez un fichier .env à partir de .env.example avant de démarrer l’application.');
  }

  try {
    await testConnection();
    console.log('Connexion a MySQL etablie.');
  } catch (err) {
    console.error('Impossible de se connecter a MySQL :', err.message);
    console.error('Verifiez votre fichier .env et que le serveur MySQL est demarre.');
    console.error('Astuce : lancez "npm run initdb" pour creer la base et les tables.');
  }

  server.listen(PORT, () => {
    console.log(`FaceLike demarre sur http://localhost:${PORT}`);
  });
}

start();

module.exports = { app, server, io };
