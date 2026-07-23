let listings = [];

const escapeListing = (value) => escapeHtml(String(value || ''));

function renderListings() {
  const query = document.getElementById('market-search').value.trim().toLowerCase();
  const category = document.getElementById('market-category').value;
  const visible = listings.filter((item) => (category === 'all' || item.category === category) && `${item.title} ${item.description}`.toLowerCase().includes(query));
  document.getElementById('listing-count').textContent = `${visible.length} annonce${visible.length > 1 ? 's' : ''}`;
  document.getElementById('market-listings').innerHTML = visible.length ? visible.map((item) => {
    const img = item.image ? `<img src="${item.image}" alt="${escapeListing(item.title)}">` : '<div class="listing-placeholder">FL</div>';
    return `<article class="listing-card" data-id="${item.id}">${img}<div class="listing-body"><span class="listing-category">${escapeListing(item.category)}</span><h2>${escapeListing(item.title)}</h2><strong>${Number(item.price).toFixed(2)} €</strong><p>${escapeListing(item.description)}</p><div class="listing-actions">${item.is_sold ? '<span class="tag">VENDU</span>' : `<button class="btn btn-primary btn-sm js-buy">Acheter</button>`}<button class="btn btn-ghost btn-sm js-contact">Contacter</button></div></div></article>`;
  }).join('') : '<div class="empty-state">Aucune annonce ne correspond à votre recherche.</div>';

  // Attacher events
  document.querySelectorAll('.js-buy').forEach(btn => btn.addEventListener('click', async (e) => {
    const card = e.target.closest('.listing-card');
    const id = card.dataset.id;
    if (!confirm('Confirmer l\'achat de cet article ?')) return;
    try {
      const res = await fetch(`/api/marketplace/listings/${id}/buy`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) return showToast(data.message || 'Erreur achat', 'error');
      showToast('Achat effectue.', 'success');
      await loadListings();
    } catch (err) { showToast('Erreur reseau.', 'error'); }
  }));
}

async function loadListings() {
  try {
    const data = await api.get('/api/marketplace/listings');
    if (!data.success) { console.error('market list error', data); listings = []; renderListings(); return; }
    listings = data.listings || [];
    renderListings();
  } catch (err) {
    console.error('Erreur chargement marketplace', err);
    listings = [];
    renderListings();
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;
  await loadListings();
  document.getElementById('market-search').addEventListener('input', renderListings);
  document.getElementById('market-category').addEventListener('change', renderListings);
  const modal = document.getElementById('listing-modal');
  document.getElementById('open-listing').addEventListener('click', () => modal.classList.add('show'));
  document.getElementById('close-listing').addEventListener('click', () => modal.classList.remove('show'));
  document.getElementById('listing-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    const fd = new FormData(form);
    console.debug('marketplace submit', Array.from(fd.keys()));
    try {
      const data = await api.post('/api/marketplace/listings', fd, true);
      if (!data.success) return showToast(data.message || 'Erreur publication', 'error');
      form.reset(); modal.classList.remove('show'); showToast('Annonce publiée.', 'success');
      await loadListings();
    } catch (err) { console.error('marketplace create error', err); showToast('Erreur reseau.', 'error'); }
  });
});