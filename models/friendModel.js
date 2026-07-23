// models/friendModel.js
const { pool } = require('../config/db');

const friendModel = {
  async sendRequest(userId, friendId) {
    const [result] = await pool.query(
      "INSERT INTO friends (user_id, friend_id, status) VALUES (?, ?, 'pending')",
      [userId, friendId]
    );
    return result.insertId;
  },

  // Cherche une relation dans n'importe quel sens entre 2 utilisateurs
  async findRelation(userId, otherId) {
    const [rows] = await pool.query(
      `SELECT * FROM friends
       WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [userId, otherId, otherId, userId]
    );
    return rows[0] || null;
  },

  async acceptRequest(userId, requesterId) {
    await pool.query(
      "UPDATE friends SET status = 'accepted' WHERE user_id = ? AND friend_id = ? AND status = 'pending'",
      [requesterId, userId]
    );
  },

  async rejectOrCancel(userId, otherId) {
    await pool.query(
      `DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [userId, otherId, otherId, userId]
    );
  },

  async removeFriend(userId, friendId) {
    await pool.query(
      `DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [userId, friendId, friendId, userId]
    );
  },

  async listFriends(userId) {
    const [rows] = await pool.query(
      `SELECT u.id, u.fullname, u.profile_picture, u.bio FROM users u
       JOIN friends f ON (
         (f.user_id = ? AND f.friend_id = u.id) OR (f.friend_id = ? AND f.user_id = u.id)
       )
       WHERE f.status = 'accepted'`,
      [userId, userId]
    );
    return rows;
  },

  // Demandes recues en attente
  async listPendingReceived(userId) {
    const [rows] = await pool.query(
      `SELECT f.id AS request_id, u.id, u.fullname, u.profile_picture FROM friends f
       JOIN users u ON u.id = f.user_id
       WHERE f.friend_id = ? AND f.status = 'pending'`,
      [userId]
    );
    return rows;
  },

  // Demandes envoyees en attente
  async listPendingSent(userId) {
    const [rows] = await pool.query(
      `SELECT f.id AS request_id, u.id, u.fullname, u.profile_picture FROM friends f
       JOIN users u ON u.id = f.friend_id
       WHERE f.user_id = ? AND f.status = 'pending'`,
      [userId]
    );
    return rows;
  },

  async areFriends(userId, otherId) {
    const [rows] = await pool.query(
      `SELECT id FROM friends
       WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) AND status = 'accepted'`,
      [userId, otherId, otherId, userId]
    );
    return rows.length > 0;
  }
};

module.exports = friendModel;
