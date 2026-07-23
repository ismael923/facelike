// controllers/adminController.js
const userModel = require('../models/userModel');
const postModel = require('../models/postModel');

const adminController = {
  async stats(req, res, next) {
    try {
      const [usersCount, postsCount] = await Promise.all([userModel.count(), postModel.count()]);
      res.json({ success: true, stats: { usersCount, postsCount } });
    } catch (err) {
      next(err);
    }
  },

  async listUsers(req, res, next) {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 200);
      const offset = parseInt(req.query.offset) || 0;
      const users = await userModel.listAll({ limit, offset });
      res.json({ success: true, users });
    } catch (err) {
      next(err);
    }
  },

  async deleteUser(req, res, next) {
    try {
      if (Number(req.params.id) === Number(req.session.user.id)) {
        return res.status(400).json({ success: false, message: 'Impossible de supprimer votre propre compte admin ici.' });
      }
      await userModel.deleteById(req.params.id);
      res.json({ success: true, message: 'Utilisateur supprime.' });
    } catch (err) {
      next(err);
    }
  },

  async banUser(req, res, next) {
    try {
      const { banned } = req.body;
      await userModel.setBanned(req.params.id, banned);
      res.json({ success: true, message: banned ? 'Utilisateur suspendu.' : 'Utilisateur reactive.' });
    } catch (err) {
      next(err);
    }
  },

  async verifyUser(req, res, next) {
    try {
      const { verified } = req.body;
      await userModel.setVerified(req.params.id, verified);
      res.json({ success: true, message: verified ? 'Compte certifie.' : 'Certification retiree.' });
    } catch (err) {
      next(err);
    }
  },

  async listPosts(req, res, next) {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 200);
      const offset = parseInt(req.query.offset) || 0;
      const posts = await postModel.listAll({ limit, offset });
      res.json({ success: true, posts });
    } catch (err) {
      next(err);
    }
  },

  async deletePost(req, res, next) {
    try {
      await postModel.deleteById(req.params.id);
      res.json({ success: true, message: 'Publication supprimee.' });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = adminController;
