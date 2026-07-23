// public/js/messages.js
// Messagerie instantanee : liste des conversations + chat temps reel (Socket.IO)

let activeConversationId = null;
let typingTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;

  await loadConversations();

  const params = new URLSearchParams(window.location.search);
  const targetId = params.get('to');
  if (targetId) openConversation(targetId);

  bindChatInput();

  document.addEventListener('facelike:new-message', (e) => {
    const message = e.detail;
    const otherId = message.sender_id === currentUser.id ? message.receiver_id : message.sender_id;
    if (Number(otherId) === Number(activeConversationId)) {
      appendMessageBubble(message);
      scrollChatToBottom();
      api.get(`/api/messages/${otherId}`); // marque comme lu cote serveur
    }
    loadConversations();
  });

  document.addEventListener('facelike:user-status', (e) => updateOnlineDot(e.detail));
  document.addEventListener('facelike:typing', (e) => {
    if (Number(e.detail.userId) === Number(activeConversationId)) {
      document.getElementById('typing-indicator').style.display = 'block';
    }
  });
  document.addEventListener('facelike:stop-typing', (e) => {
    if (Number(e.detail.userId) === Number(activeConversationId)) {
      document.getElementById('typing-indicator').style.display = 'none';
    }
  });
});

async function loadConversations() {
  const list = document.getElementById('conv-list');
  const data = await api.get('/api/messages/conversations');
  if (guardAuth(data)) return;
  if (!data.success) return;

  if (!data.conversations.length) {
    list.innerHTML = '<div class="empty-state">Aucune conversation. Recherchez un ami pour demarrer une discussion.</div>';
    return;
  }

  list.innerHTML = data.conversations.map((c) => `
    <div class="conv-item ${Number(c.user_id) === Number(activeConversationId) ? 'active' : ''}" data-user="${c.user_id}">
      <div style="position:relative;">
        <img src="${c.profile_picture}" alt="">
      </div>
      <div class="meta">
        <div class="name">${escapeHtml(c.fullname)}</div>
        <div class="preview">${c.last_sender_id === currentUser.id ? 'Vous: ' : ''}${escapeHtml(c.last_message)}</div>
      </div>
      ${c.unread_count > 0 ? `<span class="conv-unread">${c.unread_count}</span>` : ''}
    </div>
  `).join('');

  list.querySelectorAll('.conv-item').forEach((item) => {
    item.addEventListener('click', () => openConversation(item.dataset.user));
  });
}

async function openConversation(userId) {
  activeConversationId = Number(userId);
  document.querySelectorAll('.conv-item').forEach((item) => {
    item.classList.toggle('active', Number(item.dataset.user) === activeConversationId);
  });

  document.getElementById('chat-empty')?.style && (document.getElementById('chat-empty').style.display = 'none');
  document.getElementById('chat-col').style.display = 'flex';

  const profileData = await api.get(`/api/users/${userId}`);
  if (profileData.success) {
    document.getElementById('chat-head-avatar').src = profileData.user.profile_picture;
    document.getElementById('chat-head-name').textContent = profileData.user.fullname;
  }

  const data = await api.get(`/api/messages/${userId}`);
  const container = document.getElementById('chat-messages');
  container.innerHTML = '';
  if (data.success) {
    data.messages.forEach((m) => appendMessageBubble(m));
    scrollChatToBottom();
  }
  loadConversations();
}

function appendMessageBubble(message) {
  const container = document.getElementById('chat-messages');
  const mine = message.sender_id === currentUser.id;
  const bubble = document.createElement('div');
  bubble.className = `msg-bubble ${mine ? 'mine' : 'theirs'}`;
  bubble.innerHTML = `${escapeHtml(message.content)}<span class="msg-time">${timeAgo(message.created_at)}</span>`;
  container.appendChild(bubble);
}

function scrollChatToBottom() {
  const container = document.getElementById('chat-messages');
  container.scrollTop = container.scrollHeight;
}

function updateOnlineDot(payload) {
  const item = document.querySelector(`.conv-item[data-user="${payload.userId}"]`);
  if (!item) return;
  let dot = item.querySelector('.online-dot');
  if (payload.online && !dot) {
    dot = document.createElement('span');
    dot.className = 'online-dot';
    item.querySelector('div[style]').appendChild(dot);
  } else if (!payload.online && dot) {
    dot.remove();
  }
}

function bindChatInput() {
  const form = document.getElementById('chat-input-form');
  const input = document.getElementById('chat-input');

  input?.addEventListener('input', () => {
    if (!activeConversationId) return;
    socket.emit('typing', { receiverId: activeConversationId });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket.emit('stop_typing', { receiverId: activeConversationId }), 1200);
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const content = input.value.trim();
    if (!content || !activeConversationId) return;

    socket.emit('private_message', { receiverId: activeConversationId, content });
    input.value = '';
    clearTimeout(typingTimeout);
    socket.emit('stop_typing', { receiverId: activeConversationId });
  });
}
