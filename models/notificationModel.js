// models/notificationModel.js
const { pool } = require('../config/db');

const notificationModel = {
  async create({ userId, senderId, type, referenceId, content }) {
    // On evite de notifier une action qu'on fait sur soi-meme
    if (Number(userId) === Number(senderId)) return null;
    const [result] = await pool.query(
      'INSERT INTO notifications (user_id, sender_id, type, reference_id, content) VALUES (?, ?, ?, ?, ?)',
      [userId, senderId, type, referenceId, content]
    );
    return result.insertId;
  },

  async getByUser(userId, { limit = 30, offset = 0 } = {}) {
    const [rows] = await pool.query(
      `SELECT n.*, u.fullname AS sender_name, u.profile_picture AS sender_picture
       FROM notifications n
       JOIN users u ON u.id = n.sender_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return rows;
  },

  async countUnread(userId) {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    return rows[0].total;
  },

  async markAsRead(id, userId) {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
  },

  async markAllAsRead(userId) {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
  }
};

module.exports = notificationModel;
