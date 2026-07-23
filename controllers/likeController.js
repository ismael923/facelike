// controllers/likeController.js
const likeModel = require('../models/likeModel');
const postModel = require('../models/postModel');
const notificationModel = require('../models/notificationModel');

const REACTION_LABELS = {
  like: 'aime',
  love: 'adore',
  haha: 'trouve drole',
  wow: 'trouve impressionnant',
  sad: 'est triste pour',
  angry: 'est enerve par'
};

const likeController = {
  // Definit / retire la reaction de l'utilisateur sur une publication.
  // Reappliquer la meme reaction annule le like (toggle), en choisir une autre la remplace.
  async react(req, res, next) {
    try {
      const postId = req.params.postId;
      const type = (req.body.type || 'like').toLowerCase();

      if (!likeModel.isValidType(type)) {
        return res.status(400).json({ success: false, message: 'Type de reaction invalide.' });
      }

      const post = await postModel.findById(postId);
      if (!post) return res.status(404).json({ success: false, message: 'Publication introuvable.' });

      const current = await likeModel.getUserReaction(postId, req.session.user.id);

      let myReaction = null;
      if (current === type) {
        await likeModel.remove(postId, req.session.user.id);
        myReaction = null;
      } else {
        await likeModel.setReaction(postId, req.session.user.id, type);
        myReaction = type;

        if (!current) {
          const label = REACTION_LABELS[type] || REACTION_LABELS.like;
          const content = `${req.session.user.fullname} ${label} votre publication.`;
          await notificationModel.create({
            userId: post.user_id,
            senderId: req.session.user.id,
            type: 'like',
            referenceId: postId,
            content
          });
          req.app.get('notify')?.(post.user_id, { type: 'like', content, referenceId: postId });
        }
      }

      const { summary, total } = await likeModel.getSummary(postId);
      res.json({ success: true, myReaction, summary, likes_count: total });
    } catch (err) {
      next(err);
    }
  },

  async summary(req, res, next) {
    try {
      const postId = req.params.postId;
      const { summary, total } = await likeModel.getSummary(postId);
      const myReaction = await likeModel.getUserReaction(postId, req.session.user.id);
      res.json({ success: true, summary, likes_count: total, myReaction });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = likeController;
