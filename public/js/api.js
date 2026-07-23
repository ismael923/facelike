// public/js/api.js
// Petites fonctions utilitaires partagees par toutes les pages FaceLike.

const api = {
  async request(method, url, body, isFormData = false) {
    const options = { method, headers: {}, credentials: 'same-origin' };
    if (body) {
      if (isFormData) {
        options.body = body;
      } else {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
    }
    const res = await fetch(url, options);
    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = { success: false, message: 'Reponse serveur invalide.' };
    }
    if (!res.ok && !data.message) {
      data.message = `Erreur ${res.status}`;
    }
    return data;
  },
  get(url) { return this.request('GET', url); },
  post(url, body, isFormData) { return this.request('POST', url, body, isFormData); },
  put(url, body, isFormData) { return this.request('PUT', url, body, isFormData); },
  del(url) { return this.request('DELETE', url); }
};

function showToast(message, type = 'default') {
  let stack = document.getElementById('toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toast-stack';
    document.body.appendChild(stack);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function timeAgo(dateStr) {
  const date = new Date(dateStr.replace(' ', 'T'));
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const steps = [
    ['an', 31536000], ['mois', 2592000], ['j', 86400],
    ['h', 3600], ['min', 60]
  ];
  for (const [label, secs] of steps) {
    const value = Math.floor(seconds / secs);
    if (value >= 1) return `il y a ${value} ${label}`;
  }
  return 'a l\'instant';
}

// Redirige vers login si la session a expire (utilise apres chaque appel API critique)
function guardAuth(data) {
  if (data && data.message === 'Non authentifie. Veuillez vous connecter.') {
    window.location.href = '/login.html';
    return true;
  }
  return false;
}
