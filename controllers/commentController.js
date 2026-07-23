// controllers/commentController.js
const commentModel = require('../models/commentModel');
const postModel = require('../models/postModel');
const notificationModel = require('../models/notificationModel');

const commentController = {
  async add(req, res, next) {
    try {
      const { content } = req.body;
      const postId = req.params.postId;
      if (!content || !content.trim()) {
        return res.status(400).json({ success: false, message: 'Le commentaire ne peut pas etre vide.' });
      }
      const post = await postModel.findById(postId);
      if (!post) return res.status(404).json({ success: false, message: 'Publication introuvable.' });

      const commentId = await commentModel.create({ postId, userId: req.session.user.id, content: content.trim() });

      await notificationModel.create({
        userId: post.user_id,
        senderId: req.session.user.id,
        type: 'comment',
        referenceId: postId,
        content: `${req.session.user.fullname} a commente votre publication.`
      });

      const comments = await commentModel.getByPost(postId);
      const newComment = comments.find((c) => c.id === commentId);

      req.app.get('notify')?.(post.user_id, {
        type: 'comment',
        content: `${req.session.user.fullname} a commente votre publication.`,
        referenceId: postId
      });

      res.status(201).json({ success: true, message: 'Commentaire ajoute.', comment: newComment });
    } catch (err) {
      next(err);
    }
  },

  async getByPost(req, res, next) {
    try {
      const comments = await commentModel.getByPost(req.params.postId);
      res.json({ success: true, comments });
    } catch (err) {
      next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const comment = await commentModel.findById(req.params.id);
      if (!comment) return res.status(404).json({ success: false, message: 'Commentaire introuvable.' });
      if (comment.user_id !== req.session.user.id && !req.session.user.is_admin) {
        return res.status(403).json({ success: false, message: 'Action non autorisee.' });
      }
      await commentModel.deleteById(req.params.id);
      res.json({ success: true, message: 'Commentaire supprime.' });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = commentController;
