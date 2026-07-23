// models/userModel.js
const { pool } = require('../config/db');

const userModel = {
  async create({ fullname, email, hashedPassword }) {
    const [result] = await pool.query(
      'INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)',
      [fullname, email, hashedPassword]
    );
    return result.insertId;
  },

  async findByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.query(
      'SELECT id, fullname, email, profile_picture, bio, is_admin, is_verified, is_banned, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async updateProfile(id, { fullname, bio }) {
    await pool.query('UPDATE users SET fullname = ?, bio = ? WHERE id = ?', [fullname, bio, id]);
  },

  async updateProfilePicture(id, picturePath) {
    await pool.query('UPDATE users SET profile_picture = ? WHERE id = ?', [picturePath, id]);
  },

  async search(query, excludeUserId) {
    const [rows] = await pool.query(
      `SELECT id, fullname, profile_picture, bio, is_verified FROM users
       WHERE fullname LIKE ? AND id != ? AND is_banned = 0
       LIMIT 20`,
      [`%${query}%`, excludeUserId]
    );
    return rows;
  },

  // Suggestions d'amis : utilisateurs sans relation existante (ni amis, ni demande en cours)
  async suggestions(userId, limit = 6) {
    const [rows] = await pool.query(
      `SELECT id, fullname, profile_picture, bio, is_verified FROM users
       WHERE id != ? AND is_banned = 0
       AND id NOT IN (
         SELECT friend_id FROM friends WHERE user_id = ?
         UNION
         SELECT user_id FROM friends WHERE friend_id = ?
       )
       ORDER BY RAND() LIMIT ?`,
      [userId, userId, userId, limit]
    );
    return rows;
  },

  async listAll({ limit = 50, offset = 0 } = {}) {
    const [rows] = await pool.query(
      'SELECT id, fullname, email, profile_picture, is_admin, is_verified, is_banned, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    return rows;
  },

  async deleteById(id) {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
  },

  async setBanned(id, isBanned) {
    await pool.query('UPDATE users SET is_banned = ? WHERE id = ?', [isBanned ? 1 : 0, id]);
  },

  async setVerified(id, isVerified) {
    await pool.query('UPDATE users SET is_verified = ? WHERE id = ?', [isVerified ? 1 : 0, id]);
  },

  async count() {
    const [rows] = await pool.query('SELECT COUNT(*) AS total FROM users');
    return rows[0].total;
  },

  // ---------- Mot de passe oublie ----------
  async setResetToken(email, token, expiresAt) {
    await pool.query(
      'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?',
      [token, expiresAt, email]
    );
  },

  async findByResetToken(token) {
    const [rows] = await pool.query(
      'SELECT id, email, reset_token_expires FROM users WHERE reset_token = ?',
      [token]
    );
    return rows[0] || null;
  },

  async resetPassword(id, hashedPassword) {
    await pool.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [hashedPassword, id]
    );
  }
};

module.exports = userModel;
