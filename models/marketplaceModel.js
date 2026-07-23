const { pool } = require('../config/db');

const marketplaceModel = {
  async createListing({ userId, title, description, image, price, category }) {
    const [result] = await pool.query(
      'INSERT INTO listings (user_id, title, description, image, price, category) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, title, description, image, price, category]
    );
    return result.insertId;
  },

  async getListings({ limit = 50, offset = 0 } = {}) {
    const [rows] = await pool.query(
      `SELECT l.*, u.fullname AS seller_name, u.profile_picture AS seller_avatar FROM listings l
       JOIN users u ON u.id = l.user_id
       WHERE l.is_sold = 0
       ORDER BY l.created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT l.*, u.fullname AS seller_name, u.profile_picture AS seller_avatar FROM listings l
       JOIN users u ON u.id = l.user_id WHERE l.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async markSold(listingId) {
    await pool.query('UPDATE listings SET is_sold = 1 WHERE id = ?', [listingId]);
  },

  async createOrder({ listingId, buyerId, sellerId, amount }) {
    const [result] = await pool.query(
      'INSERT INTO orders (listing_id, buyer_id, seller_id, amount) VALUES (?, ?, ?, ?)',
      [listingId, buyerId, sellerId, amount]
    );
    return result.insertId;
  }
};

module.exports = marketplaceModel;
