// controllers/notificationController.js
const notificationModel = require('../models/notificationModel');

const notificationController = {
  async list(req, res, next) {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 30, 100);
      const offset = parseInt(req.query.offset) || 0;
      const notifications = await notificationModel.getByUser(req.session.user.id, { limit, offset });
      const unreadCount = await notificationModel.countUnread(req.session.user.id);
      res.json({ success: true, notifications, unreadCount });
    } catch (err) {
      next(err);
    }
  },

  async markAsRead(req, res, next) {
    try {
      await notificationModel.markAsRead(req.params.id, req.session.user.id);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  async markAllAsRead(req, res, next) {
    try {
      await notificationModel.markAllAsRead(req.session.user.id);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = notificationController;
