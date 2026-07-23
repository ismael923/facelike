// models/commentModel.js
const { pool } = require('../config/db');

const commentModel = {
  async create({ postId, userId, content }) {
    const [result] = await pool.query(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, userId, content]
    );
    return result.insertId;
  },

  async getByPost(postId) {
    const [rows] = await pool.query(
      `SELECT c.*, u.fullname, u.profile_picture, u.is_verified FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [postId]
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM comments WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async deleteById(id) {
    await pool.query('DELETE FROM comments WHERE id = ?', [id]);
  }
};

module.exports = commentModel;
