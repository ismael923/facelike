// controllers/userController.js
const userModel = require('../models/userModel');
const friendModel = require('../models/friendModel');

const userController = {
  async getProfile(req, res, next) {
    try {
      const targetId = req.params.id;
      const user = await userModel.findById(targetId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
      }

      let relation = 'self';
      if (Number(targetId) !== Number(req.session.user.id)) {
        const rel = await friendModel.findRelation(req.session.user.id, targetId);
        if (!rel) relation = 'none';
        else if (rel.status === 'accepted') relation = 'friends';
        else if (rel.user_id === Number(req.session.user.id)) relation = 'request_sent';
        else relation = 'request_received';
      }

      res.json({ success: true, user, relation });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const { fullname, bio } = req.body;
      if (!fullname || fullname.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Nom complet invalide.' });
      }
      await userModel.updateProfile(req.session.user.id, { fullname: fullname.trim(), bio: bio || '' });
      const updated = await userModel.findById(req.session.user.id);
      req.session.user = updated;
      res.json({ success: true, message: 'Profil mis a jour.', user: updated });
    } catch (err) {
      next(err);
    }
  },

  async uploadProfilePicture(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Aucune image envoyee.' });
      }
      const picturePath = `/uploads/${req.file.filename}`;
      await userModel.updateProfilePicture(req.session.user.id, picturePath);
      req.session.user.profile_picture = picturePath;
      res.json({ success: true, message: 'Photo de profil mise a jour.', profile_picture: picturePath });
    } catch (err) {
      next(err);
    }
  },

  async search(req, res, next) {
    try {
      const q = (req.query.q || '').trim();
      if (!q) return res.json({ success: true, results: [] });
      const results = await userModel.search(q, req.session.user.id);
      res.json({ success: true, results });
    } catch (err) {
      next(err);
    }
  },

  async suggestions(req, res, next) {
    try {
      const results = await userModel.suggestions(req.session.user.id, 6);
      res.json({ success: true, results });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = userController;
