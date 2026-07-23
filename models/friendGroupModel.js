// models/friendGroupModel.js
const { pool } = require('../config/db');

const friendGroupModel = {
  async create(userId, name) {
    const [result] = await pool.query(
      'INSERT INTO friend_groups (user_id, name) VALUES (?, ?)',
      [userId, name]
    );
    return result.insertId;
  },

  async findById(groupId) {
    const [rows] = await pool.query('SELECT * FROM friend_groups WHERE id = ?', [groupId]);
    return rows[0] || null;
  },

  // Liste des groupes d'un utilisateur, avec le nombre de membres et un apercu des avatars
  async listByUser(userId) {
    const [groups] = await pool.query(
      `SELECT g.id, g.name, g.created_at,
              (SELECT COUNT(*) FROM friend_group_members m WHERE m.group_id = g.id) AS member_count
       FROM friend_groups g
       WHERE g.user_id = ?
       ORDER BY g.created_at DESC`,
      [userId]
    );

    for (const group of groups) {
      const [preview] = await pool.query(
        `SELECT u.profile_picture FROM friend_group_members m
         JOIN users u ON u.id = m.friend_id
         WHERE m.group_id = ? ORDER BY m.created_at ASC LIMIT 4`,
        [group.id]
      );
      group.preview_avatars = preview.map((p) => p.profile_picture);
    }

    return groups;
  },

  async rename(groupId, name) {
    await pool.query('UPDATE friend_groups SET name = ? WHERE id = ?', [name, groupId]);
  },

  async deleteById(groupId) {
    await pool.query('DELETE FROM friend_groups WHERE id = ?', [groupId]);
  },

  async getMembers(groupId) {
    const [rows] = await pool.query(
      `SELECT u.id, u.fullname, u.profile_picture, u.bio, u.is_verified
       FROM friend_group_members m
       JOIN users u ON u.id = m.friend_id
       WHERE m.group_id = ?
       ORDER BY u.fullname ASC`,
      [groupId]
    );
    return rows;
  },

  async isMember(groupId, friendId) {
    const [rows] = await pool.query(
      'SELECT id FROM friend_group_members WHERE group_id = ? AND friend_id = ?',
      [groupId, friendId]
    );
    return rows.length > 0;
  },

  async addMember(groupId, friendId) {
    await pool.query(
      'INSERT IGNORE INTO friend_group_members (group_id, friend_id) VALUES (?, ?)',
      [groupId, friendId]
    );
  },

  async removeMember(groupId, friendId) {
    await pool.query(
      'DELETE FROM friend_group_members WHERE group_id = ? AND friend_id = ?',
      [groupId, friendId]
    );
  }
};

module.exports = friendGroupModel;
