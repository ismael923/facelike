// public/js/profile.js
// Page de profil : infos utilisateur, publications, amis, gestion de la relation d'amitie

let profileUserId = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  profileUserId = params.get('id') || user.id;

  await loadProfile();
  bindTabs();
  bindEditProfile();
});

async function loadProfile() {
  const data = await api.get(`/api/users/${profileUserId}`);
  if (guardAuth(data)) return;
  if (!data.success) {
    showToast('Profil introuvable.', 'error');
    return;
  }

  const { user, relation } = data;
  document.getElementById('profile-avatar').src = user.profile_picture;
  document.getElementById('profile-name').innerHTML = `${escapeHtml(user.fullname)}${renderVerifiedBadge(user.is_verified)}`;
  document.getElementById('profile-bio').textContent = user.bio || 'Aucune bio pour le moment.';

  renderRelationActions(relation);
  loadUserPosts();
  loadUserFriends();

  if (relation === 'self') {
    document.getElementById('profile-menu-wrap').style.display = 'block';
    document.getElementById('edit-fullname').value = user.fullname;
    document.getElementById('edit-bio').value = user.bio || '';
  }
}

function renderRelationActions(relation) {
  const box = document.getElementById('relation-actions');
  if (relation === 'self') {
    box.innerHTML = '';
    return;
  }
  const map = {
    none: `<button class="btn btn-coral js-send-request">+ Ajouter</button>`,
    request_sent: `<button class="btn btn-ghost js-cancel-request">Demande envoyee</button>`,
    request_received: `<button class="btn btn-coral js-accept-request">Accepter la demande</button>`,
    friends: `<button class="btn btn-ghost js-remove-friend">Amis ${ICONS.check}</button>`
  };
  box.innerHTML = map[relation] || '';

  box.querySelector('.js-send-request')?.addEventListener('click', async () => {
    const data = await api.post(`/api/friends/request/${profileUserId}`);
    if (data.success) { showToast('Demande envoyee.', 'success'); loadProfile(); }
    else showToast(data.message, 'error');
  });
  box.querySelector('.js-cancel-request')?.addEventListener('click', async () => {
    await api.post(`/api/friends/reject/${profileUserId}`);
    loadProfile();
  });
  box.querySelector('.js-accept-request')?.addEventListener('click', async () => {
    await api.post(`/api/friends/accept/${profileUserId}`);
    showToast('Vous etes maintenant amis.', 'success');
    loadProfile();
  });
  box.querySelector('.js-remove-friend')?.addEventListener('click', async () => {
    if (!confirm('Retirer cet ami ?')) return;
    await api.del(`/api/friends/${profileUserId}`);
    loadProfile();
  });
}

async function loadUserPosts() {
  const container = document.getElementById('profile-posts');
  container.innerHTML = '<div class="skeleton" style="height:120px;"></div>';
  const data = await api.get(`/api/posts/user/${profileUserId}`);
  if (!data.success) return;
  container.innerHTML = '';
  if (!data.posts.length) {
    container.innerHTML = '<div class="empty-state">Aucune publication.</div>';
    return;
  }
  data.posts.forEach((post) => container.appendChild(renderPostCard(post)));
}

async function loadUserFriends() {
  const container = document.getElementById('profile-friends');
  const data = await api.get(`/api/friends/list/${profileUserId}`);
  if (!data.success) return;
  document.getElementById('friends-count').textContent = data.friends.length;
  if (!data.friends.length) {
    container.innerHTML = '<div class="empty-state">Aucun ami pour le moment.</div>';
    return;
  }
  container.innerHTML = data.friends.map((f) => `
    <a href="/profile.html?id=${f.id}" class="friend-item" style="background:var(--white);border-radius:12px;padding:10px;box-shadow:var(--shadow-card);">
      <img src="${f.profile_picture}" alt="">
      <div class="info">${escapeHtml(f.fullname)}${renderVerifiedBadge(f.is_verified)}</div>
    </a>
  `).join('');
}

function bindTabs() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => (p.style.display = 'none'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).style.display = 'block';
    });
  });
}

function bindEditProfile() {
  const modal = document.getElementById('edit-profile-modal');
  const menuWrap = document.getElementById('profile-menu-wrap');
  const menuButton = document.getElementById('profile-menu-btn');
  const menu = document.getElementById('profile-menu');
  menuButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    menu.classList.toggle('show');
  });
  document.addEventListener('click', (event) => {
    if (!menuWrap?.contains(event.target)) menu?.classList.remove('show');
  });
  document.getElementById('edit-profile-btn')?.addEventListener('click', () => {
    const currentPicture = document.getElementById('profile-avatar')?.src;
    if (currentPicture) document.getElementById('edit-picture-preview').src = currentPicture;
    menu?.classList.remove('show');
    modal.classList.add('show');
  });
  document.getElementById('edit-profile-close')?.addEventListener('click', () => modal.classList.remove('show'));

  // Mise a jour du compteur de bio en temps reel
  document.getElementById('edit-bio')?.addEventListener('input', (e) => {
    document.getElementById('bio-length').textContent = e.target.value.length;
  });

  // Gestion de l'upload de photo avec apercu
  const pictureInput = document.getElementById('edit-picture-input');
  const dropZone = document.getElementById('picture-drop-zone');
  const picturePreview = document.getElementById('edit-picture-preview');
  
  // Fonction pour charger et afficher l'apercu
  function loadPicturePreview(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Veuillez selectionner une image valide.', 'error');
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('La photo ne doit pas depasser 5MB.', 'error');
      return false;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      picturePreview.src = e.target.result;
    };
    reader.readAsDataURL(file);
    return true;
  }

  async function uploadPicture(file) {
    if (!loadPicturePreview(file)) return;
    const formData = new FormData();
    formData.append('picture', file, file.name || 'profile-picture.jpg');
    pictureInput.disabled = true;
    try {
      const data = await api.post('/api/users/profile/picture', formData, true);
      if (data.success) {
        showToast('Photo de profil mise a jour.', 'success');
        document.getElementById('profile-avatar').src = data.profile_picture;
        document.getElementById('edit-picture-preview').src = data.profile_picture;
        document.querySelectorAll('.js-current-avatar').forEach((el) => (el.src = data.profile_picture));
      } else {
        showToast(data.message || 'La photo n’a pas pu etre envoyee.', 'error');
      }
    } catch (error) {
      showToast('Impossible de joindre le serveur pour envoyer la photo.', 'error');
    } finally {
      pictureInput.disabled = false;
      pictureInput.value = '';
    }
  }

  // Click pour ouvrir le file picker
  const openPicturePicker = (event) => {
    event?.stopPropagation();
    pictureInput?.click();
  };
  dropZone?.addEventListener('click', openPicturePicker);
  document.getElementById('choose-picture-btn')?.addEventListener('click', openPicturePicker);

  // Gestion de l'upload depuis input
  pictureInput?.addEventListener('click', (e) => e.stopPropagation());
  pictureInput?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    await uploadPicture(file);
  });

  // Drag and drop
  dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone?.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) uploadPicture(file);
  });

  // Formulaire de soumission
  document.getElementById('edit-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullname = document.getElementById('edit-fullname').value.trim();
    const bio = document.getElementById('edit-bio').value.trim();
    const data = await api.put('/api/users/profile', { fullname, bio });
    if (data.success) {
      showToast('Profil mis a jour.', 'success');
      modal.classList.remove('show');
      loadProfile();
    } else {
      showToast(data.message, 'error');
    }
  });
}
