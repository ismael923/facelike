// controllers/friendGroupController.js
const friendGroupModel = require('../models/friendGroupModel');
const friendModel = require('../models/friendModel');

// Verifie que le groupe existe et appartient bien a l'utilisateur connecte
async function requireOwnedGroup(req, res) {
  const group = await friendGroupModel.findById(req.params.id);
  if (!group) {
    res.status(404).json({ success: false, message: 'Groupe introuvable.' });
    return null;
  }
  if (group.user_id !== req.session.user.id) {
    res.status(403).json({ success: false, message: 'Action non autorisee.' });
    return null;
  }
  return group;
}

const friendGroupController = {
  async list(req, res, next) {
    try {
      const groups = await friendGroupModel.listByUser(req.session.user.id);
      res.json({ success: true, groups });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const name = (req.body.name || '').trim();
      if (!name || name.length < 2 || name.length > 60) {
        return res.status(400).json({ success: false, message: 'Le nom du groupe doit contenir entre 2 et 60 caracteres.' });
      }
      const groupId = await friendGroupModel.create(req.session.user.id, name);
      res.status(201).json({ success: true, message: 'Groupe cree.', group: { id: groupId, name, member_count: 0, preview_avatars: [] } });
    } catch (err) {
      next(err);
    }
  },

  async rename(req, res, next) {
    try {
      const group = await requireOwnedGroup(req, res);
      if (!group) return;

      const name = (req.body.name || '').trim();
      if (!name || name.length < 2 || name.length > 60) {
        return res.status(400).json({ success: false, message: 'Le nom du groupe doit contenir entre 2 et 60 caracteres.' });
      }
      await friendGroupModel.rename(group.id, name);
      res.json({ success: true, message: 'Groupe renomme.' });
    } catch (err) {
      next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const group = await requireOwnedGroup(req, res);
      if (!group) return;

      await friendGroupModel.deleteById(group.id);
      res.json({ success: true, message: 'Groupe supprime.' });
    } catch (err) {
      next(err);
    }
  },

  async getMembers(req, res, next) {
    try {
      const group = await requireOwnedGroup(req, res);
      if (!group) return;

      const members = await friendGroupModel.getMembers(group.id);
      res.json({ success: true, group, members });
    } catch (err) {
      next(err);
    }
  },

  async addMember(req, res, next) {
    try {
      const group = await requireOwnedGroup(req, res);
      if (!group) return;

      const friendId = req.params.friendId;
      const areFriends = await friendModel.areFriends(req.session.user.id, friendId);
      if (!areFriends) {
        return res.status(400).json({ success: false, message: 'Vous ne pouvez ajouter que des amis a un groupe.' });
      }

      await friendGroupModel.addMember(group.id, friendId);
      res.json({ success: true, message: 'Ami ajoute au groupe.' });
    } catch (err) {
      next(err);
    }
  },

  async removeMember(req, res, next) {
    try {
      const group = await requireOwnedGroup(req, res);
      if (!group) return;

      await friendGroupModel.removeMember(group.id, req.params.friendId);
      res.json({ success: true, message: 'Ami retire du groupe.' });
    } catch (err) {
      next(err);
    }
  }
};

module.exports = friendGroupController;
