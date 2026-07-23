// models/messageModel.js
const { pool } = require('../config/db');

const messageModel = {
  async create({ senderId, receiverId, content }) {
    const [result] = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [senderId, receiverId, content]
    );
    return result.insertId;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM messages WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async getConversation(userId, otherId, { limit = 50, offset = 0 } = {}) {
    const [rows] = await pool.query(
      `SELECT * FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC
       LIMIT ? OFFSET ?`,
      [userId, otherId, otherId, userId, limit, offset]
    );
    return rows;
  },

  // Liste des conversations recentes d'un utilisateur (derniers messages par interlocuteur)
  async listConversations(userId) {
    const [rows] = await pool.query(
      `SELECT
          u.id AS user_id,
          u.fullname,
          u.profile_picture,
          m.content AS last_message,
          m.created_at AS last_message_at,
          m.sender_id AS last_sender_id,
          (SELECT COUNT(*) FROM messages um
             WHERE um.sender_id = u.id AND um.receiver_id = ? AND um.is_read = 0) AS unread_count
       FROM messages m
       JOIN users u ON u.id = IF(m.sender_id = ?, m.receiver_id, m.sender_id)
       WHERE m.id IN (
          SELECT MAX(id) FROM messages
          WHERE sender_id = ? OR receiver_id = ?
          GROUP BY IF(sender_id = ?, receiver_id, sender_id)
       )
       ORDER BY m.created_at DESC`,
      [userId, userId, userId, userId, userId]
    );
    return rows;
  },

  async markConversationRead(userId, otherId) {
    await pool.query(
      'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
      [otherId, userId]
    );
  }
};

module.exports = messageModel;
