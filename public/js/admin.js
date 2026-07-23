// public/js/admin.js
// Tableau de bord administrateur : statistiques, gestion utilisateurs et publications

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;
  if (!user.is_admin) {
    window.location.href = '/index.html';
    return;
  }

  loadStats();
  loadUsersTable();
  loadPostsTable();

  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.admin-panel').forEach((p) => p.classList.remove('active-panel'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.panel).classList.add('active-panel');
    });
  });
});

async function loadStats() {
  const data = await api.get('/api/admin/stats');
  if (!data.success) return;
  document.getElementById('stat-users').textContent = data.stats.usersCount;
  document.getElementById('stat-posts').textContent = data.stats.postsCount;
}

async function loadUsersTable() {
  const tbody = document.getElementById('users-table-body');
  const data = await api.get('/api/admin/users');
  if (!data.success) return;

  tbody.innerHTML = data.users.map((u) => `
    <tr data-id="${u.id}">
      <td>${u.id}</td>
      <td>${escapeHtml(u.fullname)}${renderVerifiedBadge(u.is_verified)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>
        ${u.is_admin ? '<span class="pill admin">Admin</span>' : ''}
        ${u.is_verified ? '<span class="pill verified">Certifie</span>' : ''}
        ${u.is_banned ? '<span class="pill banned">Suspendu</span>' : '<span class="pill ok">Actif</span>'}
      </td>
      <td>
        <button class="btn btn-ghost btn-sm js-toggle-verified" data-verified="${u.is_verified}">${u.is_verified ? 'Decertifier' : 'Certifier'}</button>
        <button class="btn btn-ghost btn-sm js-toggle-ban" data-banned="${u.is_banned}">${u.is_banned ? 'Reactiver' : 'Suspendre'}</button>
        <button class="btn btn-coral btn-sm js-delete-user">Supprimer</button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.js-toggle-verified').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('tr');
      const currentlyVerified = btn.dataset.verified === '1';
      const data = await api.put(`/api/admin/users/${row.dataset.id}/verify`, { verified: !currentlyVerified });
      if (data.success) { showToast(data.message, 'success'); loadUsersTable(); }
      else showToast(data.message, 'error');
    });
  });

  tbody.querySelectorAll('.js-toggle-ban').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('tr');
      const currentlyBanned = btn.dataset.banned === '1';
      const data = await api.put(`/api/admin/users/${row.dataset.id}/ban`, { banned: !currentlyBanned });
      if (data.success) { showToast(data.message, 'success'); loadUsersTable(); }
    });
  });
  tbody.querySelectorAll('.js-delete-user').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Supprimer definitivement cet utilisateur ?')) return;
      const row = btn.closest('tr');
      const data = await api.del(`/api/admin/users/${row.dataset.id}`);
      if (data.success) { row.remove(); showToast(data.message, 'success'); loadStats(); }
      else showToast(data.message, 'error');
    });
  });
}

async function loadPostsTable() {
  const tbody = document.getElementById('posts-table-body');
  const data = await api.get('/api/admin/posts');
  if (!data.success) return;

  tbody.innerHTML = data.posts.map((p) => `
    <tr data-id="${p.id}">
      <td>${p.id}</td>
      <td>${escapeHtml(p.fullname)}</td>
      <td class="ellipsis">${escapeHtml(p.content || '')}</td>
      <td>${timeAgo(p.created_at)}</td>
      <td><button class="btn btn-coral btn-sm js-delete-post">Supprimer</button></td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.js-delete-post').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Supprimer cette publication ?')) return;
      const row = btn.closest('tr');
      const data = await api.del(`/api/admin/posts/${row.dataset.id}`);
      if (data.success) { row.remove(); showToast(data.message, 'success'); loadStats(); }
    });
  });
}
