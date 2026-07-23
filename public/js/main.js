// public/js/main.js
// Logique partagee par toutes les pages "connectees" (topbar, notifications, socket, recherche)

let currentUser = null;
let socket = null;

// Bibliotheque d'icones SVG (style trait, coherente avec le theme bleu) —
// remplace les emojis d'interface. Les emojis de reactions (like/love/haha...)
// restent volontairement des emojis (comme sur Facebook/Messenger).
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5 12 3l9 6.5"/><path d="M5 10v10a1 1 0 0 0 1 1h3v-6h6v6h3a1 1 0 0 0 1-1V10"/></svg>',
  message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
};

// Badge bleu de certification (comptes stars / administrateurs) - sceau festonne style Twitter/Meta
function renderVerifiedBadge(isVerified) {
  if (!isVerified) return '';
  return `<span class="verified-badge" title="Compte certifie">
    <svg viewBox="0 0 24 24" fill="none">
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="#2563EB"/>
      <path d="m8.5 12.2 2.2 2.2 4.3-4.5" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </span>`;
}

async function initShell() {
  const data = await api.get('/api/auth/me');
  if (!data.success) {
    window.location.href = '/login.html';
    return null;
  }
  currentUser = data.user;

  renderSettingsWidget();
  highlightActiveNav();

  document.querySelectorAll('.js-current-avatar').forEach((el) => (el.src = currentUser.profile_picture));
  document.querySelectorAll('.js-current-name').forEach((el) => (el.textContent = currentUser.fullname));
  addFeatureNavLinks();
  if (currentUser.is_admin) {
    document.querySelectorAll('.js-admin-link').forEach((el) => (el.style.display = 'flex'));
  }

  connectSocket();
  bindTopbar();
  loadNotifications();
  loadFriendSuggestionsWidget();

  return currentUser;
}

function addFeatureNavLinks() {
  document.querySelectorAll('.topbar-icons').forEach((nav) => {
    const addLink = (path, className, label, icon) => {
      let link = nav.querySelector(`a[href="${path}"]`);
      if (!link) {
        link = document.createElement('a');
        link.href = path;
        nav.insertBefore(link, nav.querySelector('.avatar-btn') || null);
      }
      link.className = `feature-nav-link ${className}`;
      link.setAttribute('aria-label', label);
      link.title = label;
      link.innerHTML = icon;
    };
    addLink('/marketplace.html', 'js-marketplace-link', 'Marketplace', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18l-1 12H4L3 9Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3M3 9h18"/></svg>');
    addLink('/live.html', 'live-nav-link js-live-link', 'Live', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="m17 10 4-2v8l-4-2M8 3v3M12 3v3"/></svg>');
  });
}

// Widget flottant "Parametres" (bas-gauche, present sur toutes les pages) :
// regroupe l'acces a l'administration et la deconnexion.
function renderSettingsWidget() {
  if (document.getElementById('settings-widget')) return;

  const wrap = document.createElement('div');
  wrap.id = 'settings-widget';
  wrap.className = 'settings-widget';
  wrap.innerHTML = `
    <div class="settings-panel" id="settings-panel">
      <a href="/marketplace.html" class="settings-item"><span class="ico">🛍</span> Marketplace</a>
      <a href="/live.html" class="settings-item"><span class="ico">●</span> Live</a>
      <a href="/admin.html" class="settings-item js-admin-link" style="display:none;">
        <span class="ico">${ICONS.shield}</span> Administration
      </a>
      <button class="settings-item danger js-logout">
        <span class="ico">${ICONS.logout}</span> Deconnexion
      </button>
    </div>
    <button class="settings-toggle" id="settings-toggle" type="button">
      <img class="js-current-avatar" src="/images/default-avatar.png" alt="">
      <span class="settings-label">
        <span class="settings-name js-current-name">Mon compte</span>
        <span class="settings-sub">Parametres</span>
      </span>
      <span class="settings-gear">${ICONS.settings}</span>
    </button>
  `;
  document.body.appendChild(wrap);

  const toggleBtn = document.getElementById('settings-toggle');
  const panel = document.getElementById('settings-panel');

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('show');
  });
  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) panel.classList.remove('show');
  });
}

// Met en surbrillance l'icone de navigation correspondant a la page courante
function highlightActiveNav() {
  document.querySelectorAll('.nav-icon').forEach((el) => {
    if (el.getAttribute('href') === window.location.pathname) el.classList.add('active');
  });
}

function connectSocket() {
  socket = io({ withCredentials: true });

  socket.on('notification', (notif) => {
    showToast(notif.content);
    loadNotifications();
  });

  socket.on('private_message', (message) => {
    document.dispatchEvent(new CustomEvent('facelike:new-message', { detail: message }));
    if (message.sender_id !== currentUser.id) {
      loadNotifications();
    }
  });

  socket.on('user_status', (payload) => {
    document.dispatchEvent(new CustomEvent('facelike:user-status', { detail: payload }));
  });

  socket.on('typing', (payload) => {
    document.dispatchEvent(new CustomEvent('facelike:typing', { detail: payload }));
  });
  socket.on('stop_typing', (payload) => {
    document.dispatchEvent(new CustomEvent('facelike:stop-typing', { detail: payload }));
  });
}

// Global handler: place or remove a small green dot near avatars when a user is online
document.addEventListener('facelike:user-status', (e) => {
  const { userId, online } = e.detail || {};
  if (!userId) return;

  // 1) Elements that explicitly have data-user attribute (friend lists, conv items, etc.)
  document.querySelectorAll(`[data-user="${userId}"]`).forEach((el) => {
    const img = el.querySelector('img') || el;
    markAvatar(img, online);
  });

  // 2) Avatar images with a parent link to profile.html?id=... (posts)
  document.querySelectorAll('a[href*="/profile.html?id="] img').forEach((img) => {
    try {
      const url = new URL(img.closest('a').href, window.location.origin);
      if (String(url.searchParams.get('id')) === String(userId)) markAvatar(img, online);
    } catch (err) {}
  });

  // 3) Current topbar avatar (no id) - if it belongs to current user skip
});

function markAvatar(img, online) {
  if (!img) return;
  let wrap = img.closest('.avatar-with-indicator');
  if (!wrap) {
    wrap = document.createElement('span');
    wrap.className = 'avatar-with-indicator';
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
  }
  let dot = wrap.querySelector('.online-dot');
  if (online) {
    if (!dot) {
      dot = document.createElement('span');
      dot.className = 'online-dot';
      wrap.appendChild(dot);
    }
  } else {
    if (dot) dot.remove();
  }
}

function bindTopbar() {
  // Deconnexion
  document.querySelectorAll('.js-logout').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api.post('/api/auth/logout');
      window.location.href = '/login.html';
    });
  });

  // Dropdown notifications
  const notifBtn = document.getElementById('notif-btn');
  const notifPanel = document.getElementById('notif-panel');
  if (notifBtn && notifPanel) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifPanel.classList.toggle('show');
    });
    document.getElementById('notif-mark-all')?.addEventListener('click', async () => {
      await api.put('/api/notifications/read-all');
      loadNotifications();
    });
  }

  document.addEventListener('click', (e) => {
    if (notifPanel && !notifPanel.contains(e.target) && e.target !== notifBtn) {
      notifPanel.classList.remove('show');
    }
  });

  // Recherche globale
  const searchInput = document.getElementById('topbar-search-input');
  const searchResults = document.getElementById('topbar-search-results');
  let searchTimeout;
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      const q = searchInput.value.trim();
      if (!q) {
        searchResults.classList.remove('show');
        return;
      }
      searchTimeout = setTimeout(() => runGlobalSearch(q), 300);
    });
    document.addEventListener('click', (e) => {
      if (!searchResults.contains(e.target) && e.target !== searchInput) {
        searchResults.classList.remove('show');
      }
    });
  }
}

async function runGlobalSearch(q) {
  const searchResults = document.getElementById('topbar-search-results');
  const [usersRes, postsRes] = await Promise.all([
    api.get(`/api/users/search?q=${encodeURIComponent(q)}`),
    api.get(`/api/posts/search?q=${encodeURIComponent(q)}`)
  ]);

  let html = '';
  if (usersRes.success && usersRes.results.length) {
    html += '<div style="padding:6px 10px;font-size:.72rem;color:var(--muted);font-weight:700;">PERSONNES</div>';
    usersRes.results.forEach((u) => {
      html += `<a href="/profile.html?id=${u.id}" class="conv-item" style="border-radius:8px;">
        <img src="${u.profile_picture}" alt="">
        <div class="meta"><div class="name">${escapeHtml(u.fullname)}${renderVerifiedBadge(u.is_verified)}</div></div>
      </a>`;
    });
  }
  if (postsRes.success && postsRes.results.length) {
    html += '<div style="padding:6px 10px;font-size:.72rem;color:var(--muted);font-weight:700;">PUBLICATIONS</div>';
    postsRes.results.forEach((p) => {
      html += `<a href="/index.html?post=${p.id}" class="conv-item" style="border-radius:8px;">
        <img src="${p.profile_picture}" alt="">
        <div class="meta"><div class="name">${escapeHtml(p.fullname)}</div><div class="preview">${escapeHtml(p.content).slice(0, 60)}</div></div>
      </a>`;
    });
  }
  if (!html) html = '<div class="empty-state" style="padding:16px;">Aucun resultat</div>';

  searchResults.innerHTML = html;
  searchResults.classList.add('show');
}

async function loadNotifications() {
  const notifBadge = document.getElementById('notif-badge');
  const notifList = document.getElementById('notif-list');
  const data = await api.get('/api/notifications');
  if (!data.success) return;

  if (notifBadge) {
    if (data.unreadCount > 0) {
      notifBadge.textContent = data.unreadCount > 9 ? '9+' : data.unreadCount;
      notifBadge.style.display = 'flex';
    } else {
      notifBadge.style.display = 'none';
    }
  }

  if (notifList) {
    if (!data.notifications.length) {
      notifList.innerHTML = `<div class="empty-state"><div class="glyph">${ICONS.bell}</div>Aucune notification pour le moment</div>`;
    } else {
      notifList.innerHTML = data.notifications.map((n) => `
        <a href="${notificationTarget(n)}" class="notif-item ${n.is_read ? '' : 'unread'}" data-notification-id="${n.id}" data-user="${n.sender_id || n.reference_id || ''}">
          <img src="${n.sender_picture}" alt="" data-user="${n.sender_id || n.reference_id || ''}">
          <div class="txt">
            <div>${escapeHtml(n.content)}</div>
            <div class="time">${timeAgo(n.created_at)}</div>
          </div>
        </a>
      `).join('');
      notifList.querySelectorAll('.notif-item').forEach((item) => {
        item.addEventListener('click', async (event) => {
          event.preventDefault();
          await api.put(`/api/notifications/${item.dataset.notificationId}/read`);
          window.location.href = item.href;
        });
      });
    }
  }
}

function notificationTarget(notification) {
  const referenceId = encodeURIComponent(notification.reference_id);
  if (notification.type === 'message') return `/messages.html?to=${referenceId}`;
  if (notification.type === 'friend_request' || notification.type === 'friend_accept') return `/profile.html?id=${referenceId}`;
  if (notification.type === 'share') return `/index.html?post=${referenceId}`;
  return `/index.html?post=${referenceId}`;
}

async function loadFriendSuggestionsWidget() {
  const box = document.getElementById('pending-requests-widget');
  if (!box) return;
  const data = await api.get('/api/friends/pending');
  if (!data.success || !data.received.length) {
    box.innerHTML = '<p style="font-size:.82rem;color:var(--muted);">Aucune demande en attente.</p>';
    return;
  }
  box.innerHTML = data.received.map((r) => `
    <div class="friend-request-card" data-user="${r.id}">
      <img src="${r.profile_picture}" alt="">
      <div class="info">${escapeHtml(r.fullname)}${renderVerifiedBadge(r.is_verified)}</div>
      <div class="request-actions">
        <button class="btn btn-coral btn-sm js-accept-req" data-id="${r.id}">Accepter</button>
        <button class="btn btn-ghost btn-sm js-reject-req" data-id="${r.id}">Refuser</button>
      </div>
    </div>
  `).join('');

  box.querySelectorAll('.js-accept-req').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api.post(`/api/friends/accept/${btn.dataset.id}`);
      showToast('Demande acceptee.', 'success');
      loadFriendSuggestionsWidget();
    });
  });
  box.querySelectorAll('.js-reject-req').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api.post(`/api/friends/reject/${btn.dataset.id}`);
      loadFriendSuggestionsWidget();
    });
  });
}

