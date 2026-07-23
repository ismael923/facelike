// controllers/postController.js
const postModel = require('../models/postModel');

const friendModel = require('../models/friendModel');
const notificationModel = require('../models/notificationModel');
const postController = {
  async create(req, res, next) {
    try {
      const { content } = req.body;
      if ((!content || !content.trim()) && !req.file) {
        return res.status(400).json({ success: false, message: 'La publication doit contenir du texte ou une image.' });
      }
      const image = req.file ? `/uploads/${req.file.filename}` : null;
      const postId = await postModel.create({ userId: req.session.user.id, content: content ? content.trim() : '', image });
      const post = await postModel.findById(postId);
      res.status(201).json({ success: true, message: 'Publication creee.', post });
    } catch (err) {
      next(err);
    }
  },

  async getFeed(req, res, next) {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 20, 50);
      const offset = parseInt(req.query.offset) || 0;
      const posts = await postModel.getFeed(req.session.user.id, { limit, offset });
      res.json({ success: true, posts });
    } catch (err) {
      next(err);
    }
  },

  async getByUser(req, res, next) {
    try {
      const posts = await postModel.getByUser(req.params.userId, req.session.user.id);
      res.json({ success: true, posts });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const post = await postModel.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Publication introuvable.' });
      if (post.user_id !== req.session.user.id) {
        return res.status(403).json({ success: false, message: 'Action non autorisee.' });
      }
      const image = req.file ? `/uploads/${req.file.filename}` : null;
      await postModel.update(req.params.id, { content: req.body.content || '', image });
      const updated = await postModel.findById(req.params.id);
      res.json({ success: true, message: 'Publication modifiee.', post: updated });
    } catch (err) {
      next(err);
    }
  },

  async shareWithFriend(req, res, next) {
    try {
      const postId = req.params.id;
      const targetId = req.params.userId;
      if (Number(targetId) === Number(req.session.user.id)) {
        return res.status(400).json({ success: false, message: 'Impossible de partager avec vous-meme.' });
      }

      const post = await postModel.findById(postId);
      if (!post) return res.status(404).json({ success: false, message: 'Publication introuvable.' });
      const areFriends = await friendModel.areFriends(req.session.user.id, targetId);
      if (!areFriends) {
        return res.status(403).json({ success: false, message: 'Vous pouvez seulement partager avec un ami.' });
      }

      await notificationModel.create({
        userId: targetId,
        senderId: req.session.user.id,
        type: 'share',
        referenceId: postId,
        content: `${req.session.user.fullname} a partagé une publication avec vous.`
      });
      req.app.get('notify')?.(targetId, {
        type: 'share',
        content: `${req.session.user.fullname} a partagé une publication avec vous.`,
        referenceId: postId
      });

      res.json({ success: true, message: 'Publication partagee.' });
    } catch (err) {
      next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const post = await postModel.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Publication introuvable.' });
      if (post.user_id !== req.session.user.id && !req.session.user.is_admin) {
        return res.status(403).json({ success: false, message: 'Action non autorisee.' });
      }
      await postModel.deleteById(req.params.id);
      res.json({ success: true, message: 'Publication supprimee.' });
    } catch (err) {
      next(err);
    }
  },

  async search(req, res, next) {
    try {
      const q = (req.query.q || '').trim();
      if (!q) return res.json({ success: true, results: [] });
      const results = await postModel.search(q);
      res.json({ success: true, results });
    } catch (err) {
      next(err);
    }
  },

  async trending(req, res, next) {
    try {
      const posts = await postModel.getTrending(req.session.user.id, 5);
      res.json({ success: true, posts });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = postController;
