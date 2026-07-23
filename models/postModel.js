// models/postModel.js
const { pool } = require('../config/db');

const postModel = {
  async create({ userId, content, image }) {
    const [result] = await pool.query(
      'INSERT INTO posts (user_id, content, image) VALUES (?, ?, ?)',
      [userId, content, image]
    );
    return result.insertId;
  },

  // Fil d'actualite : posts de l'utilisateur + ses amis, plus recents en premier
  async getFeed(userId, { limit = 20, offset = 0 } = {}) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname, u.profile_picture, u.is_verified,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
              (SELECT reaction_type FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS my_reaction
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = ?
          OR p.user_id IN (
              SELECT friend_id FROM friends WHERE user_id = ? AND status = 'accepted'
              UNION
              SELECT user_id FROM friends WHERE friend_id = ? AND status = 'accepted'
          )
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, userId, userId, userId, limit, offset]
    );
    return rows;
  },

  async getByUser(userId, viewerId) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname, u.profile_picture, u.is_verified,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
              (SELECT reaction_type FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS my_reaction
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [viewerId, userId]
    );
    return rows;
  },

  // Publications tendances : les plus reagies durant les 7 derniers jours
  async getTrending(viewerId, limit = 5) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname, u.profile_picture, u.is_verified,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
              (SELECT reaction_type FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS my_reaction
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.created_at >= (NOW() - INTERVAL 7 DAY)
       HAVING likes_count > 0
       ORDER BY likes_count DESC, comments_count DESC, p.created_at DESC
       LIMIT ?`,
      [viewerId, limit]
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname, u.profile_picture, u.is_verified FROM posts p
       JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async update(id, { content, image }) {
    if (image) {
      await pool.query('UPDATE posts SET content = ?, image = ? WHERE id = ?', [content, image, id]);
    } else {
      await pool.query('UPDATE posts SET content = ? WHERE id = ?', [content, id]);
    }
  },

  async deleteById(id) {
    await pool.query('DELETE FROM posts WHERE id = ?', [id]);
  },

  async search(query) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname, u.profile_picture, u.is_verified FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.content LIKE ?
       ORDER BY p.created_at DESC LIMIT 30`,
      [`%${query}%`]
    );
    return rows;
  },

  async listAll({ limit = 50, offset = 0 } = {}) {
    const [rows] = await pool.query(
      `SELECT p.*, u.fullname FROM posts p JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows;
  },

  async count() {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM posts');
    return rows[0].total;
  }
};

module.exports = postModel;
