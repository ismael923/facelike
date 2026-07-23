// models/likeModel.js
// Gere les reactions multiples sur les publications (like, love, haha, wow, sad, angry)
const { pool } = require('../config/db');

const VALID_TYPES = ['like', 'love', 'haha', 'wow', 'sad', 'angry'];

const likeModel = {
  isValidType(type) {
    return VALID_TYPES.includes(type);
  },

  async getUserReaction(postId, userId) {
    const [rows] = await pool.query(
      'SELECT reaction_type FROM likes WHERE post_id = ? AND user_id = ?',
      [postId, userId]
    );
    return rows[0] ? rows[0].reaction_type : null;
  },

  // Cree ou met a jour la reaction de l'utilisateur sur une publication
  async setReaction(postId, userId, type) {
    await pool.query(
      `INSERT INTO likes (post_id, user_id, reaction_type) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type)`,
      [postId, userId, type]
    );
  },

  async remove(postId, userId) {
    await pool.query('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
  },

  async countForPost(postId) {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM likes WHERE post_id = ?', [postId]);
    return rows[0].total;
  },

  // Repartition des reactions par type, pour affichage detaille (ex: 12 -> {like:8, love:4})
  async getSummary(postId) {
    const [rows] = await pool.query(
      'SELECT reaction_type, COUNT(*) AS total FROM likes WHERE post_id = ? GROUP BY reaction_type',
      [postId]
    );
    const summary = {};
    let total = 0;
    rows.forEach((r) => {
      summary[r.reaction_type] = r.total;
      total += r.total;
    });
    return { summary, total };
  }
};

module.exports = likeModel;
