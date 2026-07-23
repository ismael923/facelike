// public/js/groups.js
// Gestion des groupes d'amis personnalises (creation, membres, suppression)

let activeGroupId = null;
let allFriendsCache = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;

  await loadGroupsList();
  bindNewGroupModal();
});

async function loadGroupsList() {
  const list = document.getElementById('groups-list');
  const data = await api.get('/api/friend-groups');
  console.debug('loadGroupsList -> /api/friend-groups', data);
  if (guardAuth(data)) return;

  if (!data.success || !data.groups.length) {
    list.innerHTML = '<div class="empty-state"><p class="text-muted-sm">Aucun groupe pour le moment.</p></div>';
    return;
  }

  list.innerHTML = data.groups.map((g) => `
    <div class="group-item ${g.id === activeGroupId ? 'active' : ''}" data-id="${g.id}">
      <div class="group-avatars">
        ${g.preview_avatars.length
          ? g.preview_avatars.map((a) => `<img src="${a}" alt="Avatar de membre">`).join('')
          : `<span class="group-avatars-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span>`}
      </div>
      <div class="meta">
        <div class="name">${escapeHtml(g.name)}</div>
        <div class="preview">${g.member_count} membre${g.member_count > 1 ? 's' : ''}</div>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.group-item').forEach((item) => {
    item.addEventListener('click', () => openGroup(parseInt(item.dataset.id)));
  });
}

async function openGroup(groupId) {
  activeGroupId = groupId;
  document.querySelectorAll('.group-item').forEach((item) => {
    item.classList.toggle('active', parseInt(item.dataset.id) === groupId);
  });

  const detail = document.getElementById('groups-detail');
  detail.innerHTML = '<div class="skeleton" style="height:120px;"></div>';

  const data = await api.get(`/api/friend-groups/${groupId}/members`);
  console.debug('openGroup -> /api/friend-groups/' + groupId + '/members', data);
  if (!data.success) {
    detail.innerHTML = '<div class="empty-state">Impossible de charger ce groupe.</div>';
    return;
  }

  const { group, members } = data;

  detail.innerHTML = `
    <div class="groups-detail-head">
      <div>
        <h2 id="group-name-display" class="group-title">${escapeHtml(group.name)}</h2>
        <p class="text-muted-sm">${members.length} membre${members.length > 1 ? 's' : ''}</p>
      </div>
      <div class="group-actions">
        <button class="btn btn-ghost btn-sm" id="rename-group-btn">Renommer</button>
        <button class="btn btn-ghost btn-sm" id="add-members-btn">+ Ajouter des amis</button>
        <button class="btn btn-coral btn-sm" id="delete-group-btn">Supprimer</button>
      </div>
    </div>

    <div id="group-members-list" class="group-members-grid"></div>

    <div id="add-members-panel" class="hidden mt-20 pt-16 border-top">
      <h3 class="group-add-title">Ajouter des amis a ce groupe</h3>
      <div id="addable-friends-list"></div>
    </div>
  `;

  renderMembers(members);

  document.getElementById('rename-group-btn').addEventListener('click', () => renameGroup(group));
  document.getElementById('delete-group-btn').addEventListener('click', () => deleteGroup(group));
  document.getElementById('add-members-btn').addEventListener('click', toggleAddMembersPanel);
}

function renderMembers(members) {
  const box = document.getElementById('group-members-list');
  if (!members.length) {
    box.innerHTML = '<p class="text-muted-sm" style="padding:10px 0;">Ce groupe est vide pour le moment.</p>';
    return;
  }
  box.innerHTML = members.map((m) => `
    <div class="group-member-card" data-id="${m.id}">
      <a href="/profile.html?id=${m.id}"><img src="${m.profile_picture}" alt="Avatar de ${escapeHtml(m.fullname)}"></a>
      <div class="info">
        <a href="/profile.html?id=${m.id}" class="link-reset">${escapeHtml(m.fullname)}${renderVerifiedBadge(m.is_verified)}</a>
      </div>
      <button class="btn btn-ghost btn-sm js-remove-member" data-id="${m.id}">Retirer</button>
    </div>
  `).join('');

  box.querySelectorAll('.js-remove-member').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const data = await api.del(`/api/friend-groups/${activeGroupId}/members/${btn.dataset.id}`);
      if (data.success) {
        btn.closest('.group-member-card').remove();
        showToast('Ami retire du groupe.', 'success');
        loadGroupsList();
      }
    });
  });
}

async function toggleAddMembersPanel() {
  const panel = document.getElementById('add-members-panel');
  const isHidden = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !isHidden);
  if (!isHidden) return;

  if (!allFriendsCache) {
    const data = await api.get('/api/friends/list');
    console.debug('toggleAddMembersPanel -> /api/friends/list', data);
    allFriendsCache = data.success ? data.friends : [];
  }

  const memberIds = Array.from(document.querySelectorAll('.group-member-card')).map((el) => parseInt(el.dataset.id));
  const addable = allFriendsCache.filter((f) => !memberIds.includes(f.id));

  const box = document.getElementById('addable-friends-list');
  if (!addable.length) {
    box.innerHTML = '<p style="font-size:.82rem;color:var(--muted);">Tous vos amis sont deja dans ce groupe.</p>';
    return;
  }

  box.innerHTML = addable.map((f) => `
    <div class="friend-item friend-item--addable" data-id="${f.id}">
      <img src="${f.profile_picture}" alt="Avatar de ${escapeHtml(f.fullname)}">
      <div class="info">${escapeHtml(f.fullname)}</div>
      <button class="btn btn-coral btn-sm js-add-member" data-id="${f.id}">Ajouter</button>
    </div>
  `).join('');

  box.querySelectorAll('.js-add-member').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const data = await api.post(`/api/friend-groups/${activeGroupId}/members/${btn.dataset.id}`);
      if (data.success) {
        showToast('Ami ajoute au groupe.', 'success');
        openGroup(activeGroupId);
        loadGroupsList();
      } else {
        btn.disabled = false;
        showToast(data.message, 'error');
      }
    });
  });
}

async function renameGroup(group) {
  const newName = prompt('Nouveau nom du groupe :', group.name);
  if (!newName || !newName.trim() || newName.trim() === group.name) return;
  const data = await api.put(`/api/friend-groups/${group.id}`, { name: newName.trim() });
  if (data.success) {
    showToast('Groupe renomme.', 'success');
    openGroup(group.id);
    loadGroupsList();
  } else {
    showToast(data.message, 'error');
  }
}

async function deleteGroup(group) {
  if (!confirm(`Supprimer le groupe "${group.name}" ? Cette action est irreversible.`)) return;
  const data = await api.del(`/api/friend-groups/${group.id}`);
  if (data.success) {
    showToast('Groupe supprime.', 'success');
    activeGroupId = null;
    document.getElementById('groups-detail').innerHTML = `
      <div class="empty-state">
        <div class="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
        Selectionnez un groupe ou creez-en un nouveau pour organiser vos amis.
      </div>`;
    loadGroupsList();
  }
}

function bindNewGroupModal() {
  const modal = document.getElementById('new-group-modal');
  document.getElementById('new-group-btn').addEventListener('click', () => modal.classList.add('show'));
  document.getElementById('new-group-cancel').addEventListener('click', () => modal.classList.remove('show'));

  document.getElementById('new-group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('new-group-name');
    const name = input.value.trim();
    if (!name) return;

    const data = await api.post('/api/friend-groups', { name });
    if (data.success) {
      input.value = '';
      modal.classList.remove('show');
      showToast('Groupe cree.', 'success');
      await loadGroupsList();
      openGroup(data.group.id);
    } else {
      showToast(data.message, 'error');
    }
  });
}
