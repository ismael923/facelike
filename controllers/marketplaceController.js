const marketplaceModel = require('../models/marketplaceModel');
const path = require('path');

const marketplaceController = {
  async list(req, res, next) {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 200);
      const offset = parseInt(req.query.offset) || 0;
      const listings = await marketplaceModel.getListings({ limit, offset });
      res.json({ success: true, listings });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      if (!req.session.user) {
        console.debug('marketplace.create: missing session user', { body: req.body, file: req.file });
        return res.status(401).json({ success: false, message: 'Non authentifie. Veuillez vous connecter.' });
      }
      const { title, description, price, category } = req.body;
      if (!title || !title.trim()) return res.status(400).json({ success: false, message: 'Titre requis.' });
      const image = req.file ? `/uploads/${req.file.filename}` : null;
      const id = await marketplaceModel.createListing({ userId: req.session.user.id, title: title.trim(), description: (description||'').trim(), image, price: parseFloat(price) || 0.0, category: category || 'general' });
      const listing = await marketplaceModel.findById(id);
      res.status(201).json({ success: true, listing });
    } catch (err) {
      next(err);
    }
  },

  async buy(req, res, next) {
    try {
      if (!req.session.user) return res.status(401).json({ success: false, message: 'Login requis.' });
      const listingId = parseInt(req.params.id);
      const listing = await marketplaceModel.findById(listingId);
      if (!listing) return res.status(404).json({ success: false, message: 'Annonce introuvable.' });
      if (listing.is_sold) return res.status(400).json({ success: false, message: 'Article deja vendu.' });
      // Ici on simule l'achat (paiement hors scope)
      const orderId = await marketplaceModel.createOrder({ listingId, buyerId: req.session.user.id, sellerId: listing.user_id, amount: listing.price });
      await marketplaceModel.markSold(listingId);
      // Notification cote socket si present
      try { req.app.get('notify') && req.app.get('notify')(listing.user_id, { type: 'market_purchase', from: req.session.user.id, listing_id: listingId, order_id: orderId }); } catch(e){}
      res.json({ success: true, message: 'Achat enregistre.', orderId });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = marketplaceController;
