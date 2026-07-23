// public/js/feed.js
// Fil d'actualite : composer, publications, reactions multiples, commentaires, tendances

let feedOffset = 0;
const FEED_LIMIT = 10;
let selectedImageFile = null;
let currentSharePostId = null;
let shareFriendsCache = null;

const REACTIONS = {
  like:  { emoji: '\u{1F44D}', label: "J'aime" },
  love:  { emoji: '\u{2764}\u{FE0F}', label: 'J\'adore' },
  haha:  { emoji: '\u{1F602}', label: 'Haha' },
  wow:   { emoji: '\u{1F62E}', label: 'Wouah' },
  sad:   { emoji: '\u{1F622}', label: 'Triste' },
  angry: { emoji: '\u{1F621}', label: 'Grr' }
};

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;

  document.querySelectorAll('.js-current-avatar-composer').forEach((el) => (el.src = user.profile_picture));

  // Ces elements n'existent que sur la page d'accueil (index.html) ;
  // sur les autres pages (profil...) seule la fonction renderPostCard est reutilisee.
  if (document.getElementById('feed-container')) {
    bindComposer();
    loadFeed(true);
    loadPeopleSuggestions();
    loadOnlineFriendsWidget();
    loadTrendingWidget();
    document.getElementById('load-more-btn')?.addEventListener('click', () => loadFeed(false));
    const shareModal = document.getElementById('share-modal');
    document.getElementById('share-close')?.addEventListener('click', () => shareModal?.classList.remove('show'));
    document.getElementById('share-close-bottom')?.addEventListener('click', () => shareModal?.classList.remove('show'));
    document.getElementById('share-copy-link')?.addEventListener('click', async () => {
      if (!currentSharePostId) return;
      const url = `${window.location.origin}/index.html?post=${currentSharePostId}`;
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast('Lien copié.', 'success');
      } else {
        showToast(url, 'default');
      }
    });
    shareModal?.addEventListener('click', (event) => {
      if (event.target.id === 'share-modal') shareModal.classList.remove('show');
    });
  }
});

// Suggestions d'amis (page d'accueil) : personnes sans relation existante
async function loadPeopleSuggestions() {
  const box = document.getElementById('friend-suggestions-widget');
  if (!box) return;

  const data = await api.get('/api/users/suggestions');
  if (!data.success || !data.results.length) {
    box.innerHTML = '<p class="text-muted-sm">Aucune suggestion pour le moment.</p>';
    return;
  }

  box.innerHTML = data.results.map((u) => `
    <div class="friend-request-card" data-user="${u.id}">
      <a href="/profile.html?id=${u.id}"><img src="${u.profile_picture}" alt="Avatar de ${escapeHtml(u.fullname)}" data-user="${u.id}"></a>
      <div class="info"><a href="/profile.html?id=${u.id}" class="link-reset">${escapeHtml(u.fullname)}${renderVerifiedBadge(u.is_verified)}</a></div>
      <button class="btn btn-coral btn-sm js-add-suggestion" data-id="${u.id}">Ajouter</button>
    </div>
  `).join('');

  box.querySelectorAll('.js-add-suggestion').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const data = await api.post(`/api/friends/request/${btn.dataset.id}`);
      if (data.success) {
        showToast('Demande envoyee.', 'success');
        btn.closest('.friend-request-card').remove();
        if (!box.children.length) {
          box.innerHTML = '<p style="font-size:.82rem;color:var(--muted);">Aucune suggestion pour le moment.</p>';
        }
      } else {
        btn.disabled = false;
        showToast(data.message, 'error');
      }
    });
  });
}

// Amis en ligne (page d'accueil) : liste des amis, mise a jour en temps reel via Socket.IO
async function loadOnlineFriendsWidget() {
  const box = document.getElementById('online-friends-widget');
  if (!box) return;

  const data = await api.get('/api/friends/list');
  console.debug('loadOnlineFriendsWidget -> /api/friends/list', data);
  if (!data.success) return;

  if (!data.friends.length) {
    box.innerHTML = '<p class="text-muted-sm">Ajoutez des amis pour les voir ici.</p>';
    return;
  }

  box.innerHTML = data.friends.map((f) => `
    <a href="/profile.html?id=${f.id}" class="friend-item" data-user="${f.id}">
      <span class="avatar-with-indicator">
        <img src="${f.profile_picture}" alt="Avatar de ${escapeHtml(f.fullname)}" data-user="${f.id}">
        <span class="online-dot hidden"></span>
      </span>
      <div class="info">${escapeHtml(f.fullname)}${renderVerifiedBadge(f.is_verified)}</div>
    </a>
  `).join('');
  // rely on global `facelike:user-status` handler in main.js, but keep a local toggle
  document.addEventListener('facelike:user-status', (e) => {
    const dot = box.querySelector(`[data-user="${e.detail.userId}"] .online-dot`);
    if (dot) dot.classList.toggle('hidden', !e.detail.online);
  });
}

// Publications tendances (page d'accueil) : les plus reagies des 7 derniers jours
async function loadTrendingWidget() {
  const box = document.getElementById('trending-widget');
  if (!box) return;

  const data = await api.get('/api/posts/trending');
  if (!data.success || !data.posts.length) {
    box.innerHTML = '<p class="text-muted-sm">Pas encore de tendances cette semaine.</p>';
    return;
  }

  box.innerHTML = data.posts.map((p) => `
    <a href="/profile.html?id=${p.user_id}" class="trending-item">
      <img src="${p.profile_picture}" alt="Avatar de ${escapeHtml(p.fullname)}" data-user="${p.user_id}">
      <div class="txt">
        <span class="tname">${escapeHtml(p.fullname)}${renderVerifiedBadge(p.is_verified)}</span><br>
        ${escapeHtml((p.content || '').slice(0, 60))}${(p.content || '').length > 60 ? '…' : ''}
        <div class="stats">${p.likes_count} reactions &middot; ${p.comments_count} commentaires</div>
      </div>
    </a>
  `).join('');
}

function bindComposer() {
  const fileInput = document.getElementById('composer-image-input');
  const preview = document.getElementById('composer-preview');
  const previewImg = document.getElementById('composer-preview-img');
  const removeBtn = document.getElementById('composer-remove-image');
  const textarea = document.getElementById('composer-textarea');
  const postBtn = document.getElementById('composer-submit');
  const commentBtn = document.getElementById('composer-comment-btn');

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      fileInput.value = '';
      showToast('Choisissez un fichier image valide.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      fileInput.value = '';
      showToast('La photo ne doit pas depasser 5MB.', 'error');
      return;
    }
    selectedImageFile = file;
    previewImg.src = URL.createObjectURL(file);
    preview.classList.add('show');
  });

  removeBtn?.addEventListener('click', () => {
    selectedImageFile = null;
    fileInput.value = '';
    preview.classList.remove('show');
  });

  commentBtn?.addEventListener('click', () => textarea.focus());

  postBtn?.addEventListener('click', async () => {
    let content = textarea.value.trim();
    if (!content && !selectedImageFile) {
      showToast('Ecrivez quelque chose ou ajoutez une image.', 'error');
      return;
    }
    postBtn.disabled = true;

    const formData = new FormData();
    formData.append('content', content);
    if (selectedImageFile) formData.append('image', selectedImageFile);

    try {
      const data = await api.post('/api/posts', formData, true);
      if (data.success) {
        textarea.value = '';
        selectedImageFile = null;
        fileInput.value = '';
        preview.classList.remove('show');
        prependPost(data.post);
        showToast('Publication creee.', 'success');
      } else {
        showToast(data.message || 'Erreur lors de la publication.', 'error');
      }
    } catch (error) {
      showToast('Impossible de joindre le serveur pour publier la photo.', 'error');
    } finally {
      postBtn.disabled = false;
    }
  });
}

async function loadFeed(reset) {
  if (reset) feedOffset = 0;
  const container = document.getElementById('feed-container');
  if (!container) return;
  const loadMoreBtn = document.getElementById('load-more-btn');

  if (reset) container.innerHTML = '<div class="skeleton" style="height:140px;margin-bottom:16px;"></div>';

  const data = await api.get(`/api/posts/feed?limit=${FEED_LIMIT}&offset=${feedOffset}`);
  if (guardAuth(data)) return;

  if (reset) container.innerHTML = '';

  if (!data.success) {
    container.innerHTML = '<div class="empty-state">Impossible de charger le fil d\'actualite.</div>';
    return;
  }

  if (reset && data.posts.length === 0) {
    container.innerHTML = `<div class="empty-state">
      <div class="glyph">${ICONS.message}</div>
      Aucune publication pour le moment.<br>Ajoutez des amis ou publiez votre premier post !
    </div>`;
  }

  data.posts.forEach((post) => container.appendChild(renderPostCard(post)));

  feedOffset += data.posts.length;
  if (loadMoreBtn) loadMoreBtn.style.display = data.posts.length < FEED_LIMIT ? 'none' : 'block';
}

function prependPost(post) {
  const container = document.getElementById('feed-container');
  const emptyState = container.querySelector('.empty-state');
  if (emptyState) emptyState.remove();
  post.likes_count = 0;
  post.comments_count = 0;
  post.my_reaction = null;
  post.fullname = currentUser.fullname;
  post.profile_picture = currentUser.profile_picture;
  post.is_verified = currentUser.is_verified;
  container.prepend(renderPostCard(post));
}

function renderReactionSummaryText(count) {
  if (!count) return '';
  return `${count} reaction${count > 1 ? 's' : ''}`;
}

function renderPostCard(post) {
  const card = document.createElement('div');
  card.className = 'post-card';
  card.dataset.postId = post.id;

  const isMine = post.user_id === currentUser.id;
  const myReaction = post.my_reaction || null;
  const reactionInfo = myReaction ? REACTIONS[myReaction] : null;

  card.innerHTML = `
    <div class="post-head">
      <a href="/profile.html?id=${post.user_id}"><img class="avatar-sm" src="${post.profile_picture}" alt="" data-user="${post.user_id}"></a>
      <div class="who">
        <a href="/profile.html?id=${post.user_id}" class="name">${escapeHtml(post.fullname)}${renderVerifiedBadge(post.is_verified)}</a>
        <div class="time">${timeAgo(post.created_at)}</div>
      </div>
      ${isMine ? `<button class="post-menu-btn js-delete-post" title="Supprimer">${ICONS.x}</button>` : ''}
    </div>
    ${post.content ? `<div class="post-content">${escapeHtml(post.content)}</div>` : ''}
    ${post.image ? `<img class="post-image" src="${post.image}" alt="">` : ''}
    <div class="post-stats">
      <span class="js-likes-count">${renderReactionSummaryText(post.likes_count)}</span>
      <span class="js-comments-count">${post.comments_count} commentaires</span>
    </div>
    <div class="post-actions">
      <div class="reaction-zone">
        <div class="reaction-picker" id="picker-${post.id}">
          ${Object.entries(REACTIONS).map(([type, r]) => `<button type="button" class="reaction-option js-react" data-type="${type}" title="${r.label}">${r.emoji}</button>`).join('')}
        </div>
        <button class="reaction-main-btn js-react-toggle ${myReaction ? 'reacted' : ''}">
          <span class="remoji">${reactionInfo ? reactionInfo.emoji : '\u{1F44D}'}</span>
          <span class="js-reaction-label">${reactionInfo ? reactionInfo.label : "J'aime"}</span>
        </button>
      </div>
      <button class="post-action-btn js-toggle-comments">${ICONS.message} Commenter</button>
      <button class="post-action-btn share-btn js-share-post">${ICONS.share} Partager</button>
    </div>
    <div class="comments-section" style="display:none;">
      <div class="comments-list"></div>
      <form class="comment-form">
        <img class="avatar-xs" src="${currentUser.profile_picture}" alt="">
        <input type="text" placeholder="Ecrire un commentaire..." maxlength="500">
      </form>
    </div>
  `;

  bindReactionZone(post.id, card);
  card.querySelector('.js-toggle-comments').addEventListener('click', () => toggleComments(post.id, card));
  card.querySelector('.js-delete-post')?.addEventListener('click', () => deletePost(post.id, card));
  card.querySelector('.js-share-post').addEventListener('click', () => sharePost(post.id));
  card.querySelector('.comment-form').addEventListener('submit', (e) => submitComment(e, post.id, card));

  return card;
}

function bindReactionZone(postId, card) {
  const zone = card.querySelector('.reaction-zone');
  const mainBtn = zone.querySelector('.js-react-toggle');
  const picker = zone.querySelector('.reaction-picker');
  let hoverTimer = null;

  mainBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    picker.classList.toggle('show');
    if (picker.classList.contains('show')) return;
    const current = mainBtn.classList.contains('reacted')
      ? Object.keys(REACTIONS).find((t) => REACTIONS[t].label === mainBtn.querySelector('.js-reaction-label').textContent)
      : null;
    sendReaction(postId, card, current || 'like');
  });

  // Use click-based open only (more reliable on touch devices). Hover handlers removed.
  zone.querySelectorAll('.js-react').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      picker.classList.remove('show');
      sendReaction(postId, card, btn.dataset.type);
    });
  });

  document.addEventListener('click', (event) => {
    if (!zone.contains(event.target)) picker.classList.remove('show');
  });
}

async function sendReaction(postId, card, type) {
  const data = await api.post(`/api/likes/post/${postId}/react`, { type });
  if (guardAuth(data)) return;
  if (!data.success) {
    showToast(data.message || 'Impossible d\'envoyer la reaction.', 'error');
    return;
  }

  const zone = card.querySelector('.reaction-zone');
  const mainBtn = zone.querySelector('.js-react-toggle');
  const emojiEl = mainBtn.querySelector('.remoji');
  const labelEl = mainBtn.querySelector('.js-reaction-label');
  const countEl = card.querySelector('.js-likes-count');

  if (data.myReaction) {
    const r = REACTIONS[data.myReaction];
    emojiEl.textContent = r.emoji;
    labelEl.textContent = r.label;
    mainBtn.classList.add('reacted');
  } else {
    emojiEl.textContent = REACTIONS.like.emoji;
    labelEl.textContent = REACTIONS.like.label;
    mainBtn.classList.remove('reacted');
  }
  countEl.textContent = renderReactionSummaryText(data.likes_count);
  // update internal post dataset if present
  const cardPostId = card.dataset.postId;
  if (cardPostId && String(cardPostId) === String(postId)) {
    card.dataset.myReaction = data.myReaction || '';
  }
}

function sharePost(postId) {
  currentSharePostId = postId;
  const modal = document.getElementById('share-modal');
  if (!modal) return;
  modal.classList.add('show');
  loadShareFriends();
}

async function loadShareFriends() {
  const message = document.getElementById('share-modal-message');
  const list = document.getElementById('share-friends-list');
  if (!message || !list) return;
  message.textContent = 'Chargement de vos amis...';
  list.innerHTML = '';

  if (!shareFriendsCache) {
    const data = await api.get('/api/friends/list');
    if (!data.success) {
      message.textContent = 'Impossible de charger vos amis.';
      return;
    }
    shareFriendsCache = data.friends || [];
  }

  if (!shareFriendsCache.length) {
    message.textContent = 'Ajoutez des amis pour pouvoir partager une publication.';
    list.innerHTML = '<div class="empty-state">Vous n’avez pas encore d’amis.</div>';
    return;
  }

  message.textContent = 'Choisissez un ami avec qui partager cette publication.';
  list.innerHTML = shareFriendsCache.map((friend) => `
    <button type="button" class="share-friend-card js-share-friend" data-id="${friend.id}" aria-label="Partager avec ${escapeHtml(friend.fullname)}">
      <img src="${friend.profile_picture}" alt="Avatar de ${escapeHtml(friend.fullname)}">
      <div class="share-friend-info">
        <strong>${escapeHtml(friend.fullname)}</strong>
        <span>Partager</span>
      </div>
    </button>
  `).join('');

  list.querySelectorAll('.js-share-friend').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.id;
      btn.disabled = true;
      const data = await api.post(`/api/posts/${currentSharePostId}/share/${targetId}`);
      if (data.success) {
        showToast('Publication partagée.', 'success');
        document.getElementById('share-modal')?.classList.remove('show');
      } else {
        showToast(data.message || 'Impossible de partager la publication.', 'error');
        btn.disabled = false;
      }
    });
  });
}

async function toggleComments(postId, card) {
  const section = card.querySelector('.comments-section');
  const isHidden = section.style.display === 'none';
  section.style.display = isHidden ? 'block' : 'none';
  if (isHidden && !section.dataset.loaded) {
    section.dataset.loaded = '1';
    await loadComments(postId, card);
  }
}

async function loadComments(postId, card) {
  const list = card.querySelector('.comments-list');
  const data = await api.get(`/api/comments/post/${postId}`);
  if (!data.success) return;
  list.innerHTML = data.comments.map((c) => renderComment(c)).join('');
  bindCommentDeletes(list);
}

function renderComment(c) {
  const canDelete = c.user_id === currentUser.id || currentUser.is_admin;
  return `<div class="comment-row" data-comment-id="${c.id}">
    <img class="avatar-xs" src="${c.profile_picture}" alt="" data-user="${c.user_id}">
    <div class="comment-bubble">
      <span class="cname">${escapeHtml(c.fullname)}${renderVerifiedBadge(c.is_verified)}</span>${escapeHtml(c.content)}
      ${canDelete ? `<button class="comment-del js-del-comment" data-id="${c.id}">Supprimer</button>` : ''}
    </div>
  </div>`;
}

function bindCommentDeletes(list) {
  list.querySelectorAll('.js-del-comment').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('.comment-row');
      const data = await api.del(`/api/comments/${btn.dataset.id}`);
      if (data.success) row.remove();
    });
  });
}

async function submitComment(e, postId, card) {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const content = input.value.trim();
  if (!content) return;

  const data = await api.post(`/api/comments/post/${postId}`, { content });
  if (!data.success) {
    showToast(data.message || 'Erreur lors du commentaire.', 'error');
    return;
  }
  input.value = '';
  const list = card.querySelector('.comments-list');
  list.insertAdjacentHTML('beforeend', renderComment(data.comment));
  bindCommentDeletes(list);
  const countEl = card.querySelector('.js-comments-count');
  const current = parseInt(countEl.textContent) || 0;
  countEl.textContent = `${current + 1} commentaires`;
}

async function deletePost(postId, card) {
  if (!confirm('Supprimer cette publication ?')) return;
  const data = await api.del(`/api/posts/${postId}`);
  if (data.success) {
    card.remove();
    showToast('Publication supprimee.', 'success');
  } else {
    showToast(data.message || 'Suppression impossible.', 'error');
  }
}
