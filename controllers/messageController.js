// controllers/messageController.js
const messageModel = require('../models/messageModel');
const notificationModel = require('../models/notificationModel');

const messageController = {
  // Envoi via API REST (fallback si Socket.IO indisponible)
  async send(req, res, next) {
    try {
      const receiverId = req.params.userId;
      const { content } = req.body;
      if (!content || !content.trim()) {
        return res.status(400).json({ success: false, message: 'Le message ne peut pas etre vide.' });
      }
      const messageId = await messageModel.create({
        senderId: req.session.user.id,
        receiverId,
        content: content.trim()
      });
      const message = await messageModel.findById(messageId);

      await notificationModel.create({
        userId: receiverId,
        senderId: req.session.user.id,
        type: 'message',
        referenceId: req.session.user.id,
        content: `${req.session.user.fullname} vous a envoye un message.`
      });

      req.app.get('notify')?.(receiverId, {
        type: 'message',
        content: `Nouveau message de ${req.session.user.fullname}`,
        referenceId: req.session.user.id
      });
      req.app.get('emitToUser')?.(receiverId, 'private_message', message);

      res.status(201).json({ success: true, message });
    } catch (err) {
      next(err);
    }
  },

  async getConversation(req, res, next) {
    try {
      const otherId = req.params.userId;
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      const offset = parseInt(req.query.offset) || 0;
      const messages = await messageModel.getConversation(req.session.user.id, otherId, { limit, offset });
      await messageModel.markConversationRead(req.session.user.id, otherId);
      res.json({ success: true, messages });
    } catch (err) {
      next(err);
    }
  },

  async listConversations(req, res, next) {
    try {
      const conversations = await messageModel.listConversations(req.session.user.id);
      res.json({ success: true, conversations });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = messageController;
