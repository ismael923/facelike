// sockets/index.js
// Gere le chat prive en temps reel et la diffusion des notifications via Socket.IO

const messageModel = require('../models/messageModel');
const notificationModel = require('../models/notificationModel');

// userId (number) -> Set de socket.id (un utilisateur peut avoir plusieurs onglets ouverts)
const onlineUsers = new Map();
const liveSessions = new Map();

function addOnlineUser(userId, socketId) {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
}

function removeOnlineUser(userId, socketId) {
  const set = onlineUsers.get(userId);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) onlineUsers.delete(userId);
}

function initSockets(io, sessionMiddleware) {
  // Partage la session Express avec Socket.IO pour connaitre l'utilisateur connecte
  io.engine.use(sessionMiddleware);

  io.on('connection', (socket) => {
    const session = socket.request.session;
    const user = session && session.user;

    if (!user) {
      socket.disconnect(true);
      return;
    }

    const userId = user.id;
    addOnlineUser(userId, socket.id);
    socket.join(`user:${userId}`);
    io.emit('user_status', { userId, online: true });

    // ---- Lives : signalisation WebRTC et discussion publique ----
    socket.on('live_join', () => {
      const live = liveSessions.values().next().value;
      if (live) socket.emit('live_started', { hostId: live.hostId, title: live.title, viewerCount: live.viewers.size });
    });

    socket.on('live_start', ({ title }) => {
      const session = { hostId: userId, hostSocketId: socket.id, title: String(title || 'Ma session Live').slice(0, 80), viewers: new Set() };
      liveSessions.set(userId, session);
      socket.join(`live:${userId}`);
      io.emit('live_started', { hostId: userId, title: session.title, viewerCount: 0 });
    });

    socket.on('live_watch', ({ hostId }) => {
      const live = liveSessions.get(Number(hostId));
      if (!live || live.hostSocketId === socket.id) return;
      live.viewers.add(socket.id);
      socket.join(`live:${live.hostId}`);
      io.to(live.hostSocketId).emit('live_viewer_joined', { viewerId: userId, viewerSocketId: socket.id });
      io.emit('live_viewer_count', { hostId: live.hostId, viewerCount: live.viewers.size });
    });

    socket.on('live_offer', ({ viewerSocketId, offer }) => io.to(viewerSocketId).emit('live_offer', { hostSocketId: socket.id, offer }));
    socket.on('live_answer', ({ hostSocketId, answer }) => io.to(hostSocketId).emit('live_answer', { viewerSocketId: socket.id, answer }));
    socket.on('live_ice_candidate', ({ targetSocketId, candidate }) => io.to(targetSocketId).emit('live_ice_candidate', { senderSocketId: socket.id, candidate }));
    socket.on('live_chat', ({ hostId, content }) => {
      const live = liveSessions.get(Number(hostId));
      if (!live || !String(content || '').trim()) return;
      io.to(`live:${live.hostId}`).emit('live_chat', { userId, fullname: user.fullname, content: String(content).trim().slice(0, 300) });
    });
    socket.on('live_stop', () => stopLive(userId));

    // ---- Chat prive ----
    socket.on('private_message', async ({ receiverId, content }) => {
      try {
        if (!receiverId || !content || !content.trim()) return;

        const messageId = await messageModel.create({
          senderId: userId,
          receiverId,
          content: content.trim()
        });
        const message = await messageModel.findById(messageId);

        io.to(`user:${receiverId}`).emit('private_message', message);
        socket.emit('private_message', message); // echo a l'expediteur (autres onglets)

        const notifContent = `${user.fullname} vous a envoye un message.`;
        await notificationModel.create({
          userId: receiverId,
          senderId: userId,
          type: 'message',
          referenceId: userId,
          content: notifContent
        });
        io.to(`user:${receiverId}`).emit('notification', {
          type: 'message',
          content: notifContent,
          referenceId: userId,
          createdAt: new Date()
        });
      } catch (err) {
        console.error('Erreur private_message:', err.message);
      }
    });

    // ---- Indicateur "en train d'ecrire" ----
    socket.on('typing', ({ receiverId }) => {
      if (receiverId) io.to(`user:${receiverId}`).emit('typing', { userId });
    });
    socket.on('stop_typing', ({ receiverId }) => {
      if (receiverId) io.to(`user:${receiverId}`).emit('stop_typing', { userId });
    });

    socket.on('disconnect', () => {
      stopLive(userId, socket.id);
      removeOnlineUser(userId, socket.id);
      if (!onlineUsers.has(userId)) {
        io.emit('user_status', { userId, online: false });
      }
    });
  });

  function stopLive(userId, socketId) {
    const live = liveSessions.get(userId);
    if (!live || (socketId && live.hostSocketId !== socketId)) return;
    liveSessions.delete(userId);
    io.to(`live:${userId}`).emit('live_stopped', { hostId: userId });
    io.emit('live_viewer_count', { hostId: userId, viewerCount: 0 });
  }

  // Fonctions utilitaires exposees a app.js / controllers via req.app.set()
  return {
    isOnline: (userId) => onlineUsers.has(Number(userId)),
    emitToUser: (userId, event, payload) => io.to(`user:${userId}`).emit(event, payload),
    notify: (userId, payload) => io.to(`user:${userId}`).emit('notification', { ...payload, createdAt: new Date() })
  };
}

module.exports = initSockets;
