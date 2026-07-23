// controllers/friendController.js
const friendModel = require('../models/friendModel');
const userModel = require('../models/userModel');
const notificationModel = require('../models/notificationModel');

const friendController = {
  async sendRequest(req, res, next) {
    try {
      const friendId = req.params.userId;
      if (Number(friendId) === Number(req.session.user.id)) {
        return res.status(400).json({ success: false, message: 'Vous ne pouvez pas vous ajouter vous-meme.' });
      }
      const target = await userModel.findById(friendId);
      if (!target) return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });

      const existing = await friendModel.findRelation(req.session.user.id, friendId);
      if (existing) {
        return res.status(409).json({ success: false, message: 'Une relation existe deja avec cet utilisateur.' });
      }

      await friendModel.sendRequest(req.session.user.id, friendId);
      await notificationModel.create({
        userId: friendId,
        senderId: req.session.user.id,
        type: 'friend_request',
        referenceId: req.session.user.id,
        content: `${req.session.user.fullname} vous a envoye une demande d'ami.`
      });
      req.app.get('notify')?.(friendId, {
        type: 'friend_request',
        content: `${req.session.user.fullname} vous a envoye une demande d'ami.`,
        referenceId: req.session.user.id
      });

      res.status(201).json({ success: true, message: 'Demande d\'ami envoyee.' });
    } catch (err) {
      next(err);
    }
  },

  async acceptRequest(req, res, next) {
    try {
      const requesterId = req.params.userId;
      await friendModel.acceptRequest(req.session.user.id, requesterId);
      await notificationModel.create({
        userId: requesterId,
        senderId: req.session.user.id,
        type: 'friend_accept',
        referenceId: req.session.user.id,
        content: `${req.session.user.fullname} a accepte votre demande d'ami.`
      });
      req.app.get('notify')?.(requesterId, {
        type: 'friend_accept',
        content: `${req.session.user.fullname} a accepte votre demande d'ami.`,
        referenceId: req.session.user.id
      });
      res.json({ success: true, message: 'Demande d\'ami acceptee.' });
    } catch (err) {
      next(err);
    }
  },

  async rejectRequest(req, res, next) {
    try {
      await friendModel.rejectOrCancel(req.session.user.id, req.params.userId);
      res.json({ success: true, message: 'Demande refusee / annulee.' });
    } catch (err) {
      next(err);
    }
  },

  async removeFriend(req, res, next) {
    try {
      await friendModel.removeFriend(req.session.user.id, req.params.userId);
      res.json({ success: true, message: 'Ami supprime.' });
    } catch (err) {
      next(err);
    }
  },

  async listFriends(req, res, next) {
    try {
      const userId = req.params.userId || req.session.user.id;
      const friends = await friendModel.listFriends(userId);
      res.json({ success: true, friends });
    } catch (err) {
      next(err);
    }
  },

  async listPending(req, res, next) {
    try {
      const received = await friendModel.listPendingReceived(req.session.user.id);
      const sent = await friendModel.listPendingSent(req.session.user.id);
      res.json({ success: true, received, sent });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = friendController;
