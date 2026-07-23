// controllers/authController.js
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const userModel = require('../models/userModel');
const { buildResetLink } = require('../config/env');

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TOKEN_VALIDITY_MS = 60 * 60 * 1000; // 1 heure

const authController = {
  async register(req, res, next) {
    try {
      const { fullname, email, password, confirmPassword } = req.body;

      if (!fullname || !email || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: 'Tous les champs sont obligatoires.' });
      }
      if (fullname.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Le nom complet est trop court.' });
      }
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 6 caracteres.' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Les mots de passe ne correspondent pas.' });
      }

      const existing = await userModel.findByEmail(email);
      if (existing) {
        return res.status(409).json({ success: false, message: 'Cet email est deja utilise.' });
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      const userId = await userModel.create({ fullname: fullname.trim(), email: email.toLowerCase(), hashedPassword });

      const user = await userModel.findById(userId);
      req.session.user = user;

      res.status(201).json({ success: true, message: 'Compte cree avec succes.', user });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email et mot de passe requis.' });
      }

      const userRecord = await userModel.findByEmail(email.toLowerCase());
      if (!userRecord) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }

      if (userRecord.is_banned) {
        return res.status(403).json({ success: false, message: 'Ce compte a ete suspendu.' });
      }

      const match = await bcrypt.compare(password, userRecord.password);
      if (!match) {
        return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
      }

      delete userRecord.password;
      delete userRecord.reset_token;
      delete userRecord.reset_token_expires;
      req.session.user = userRecord;

      res.json({ success: true, message: 'Connexion reussie.', user: userRecord });
    } catch (err) {
      next(err);
    }
  },

  logout(req, res) {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true, message: 'Deconnexion reussie.' });
    });
  },

  me(req, res) {
    if (!req.session.user) {
      return res.status(401).json({ success: false, message: 'Non connecte.' });
    }
    res.json({ success: true, user: req.session.user });
  },

  // ---------- Mot de passe oublie ----------
  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      if (!email || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
      }

      const user = await userModel.findByEmail(email.toLowerCase());
      if (!user) {
        return res.status(404).json({ success: false, message: 'Aucun compte associe a cet email.' });
      }

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + RESET_TOKEN_VALIDITY_MS);
      // Format MySQL DATETIME (evite les soucis de fuseau horaire avec toISOString())
      const mysqlExpiresAt = expiresAt.toISOString().slice(0, 19).replace('T', ' ');

      await userModel.setResetToken(user.email, token, mysqlExpiresAt);

      const resetLink = buildResetLink(`${req.protocol}://${req.get('host')}`, token);

      // Aucun serveur d'envoi d'email n'est configure : le lien est renvoye
      // directement dans la reponse pour un usage local / demonstration.
      res.json({
        success: true,
        message: 'Lien de reinitialisation genere (valable 1 heure).',
        resetLink
      });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const { token, password, confirmPassword } = req.body;

      if (!token || !password || !confirmPassword) {
        return res.status(400).json({ success: false, message: 'Tous les champs sont obligatoires.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 6 caracteres.' });
      }
      if (password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Les mots de passe ne correspondent pas.' });
      }

      const user = await userModel.findByResetToken(token);
      if (!user) {
        return res.status(400).json({ success: false, message: 'Lien de reinitialisation invalide.' });
      }

      const expiresAt = new Date(user.reset_token_expires);
      if (Date.now() > expiresAt.getTime()) {
        return res.status(400).json({ success: false, message: 'Ce lien de reinitialisation a expire. Faites une nouvelle demande.' });
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      await userModel.resetPassword(user.id, hashedPassword);

      res.json({ success: true, message: 'Mot de passe reinitialise avec succes.' });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = authController;
