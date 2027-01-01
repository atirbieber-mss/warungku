const $ = (selector) => document.querySelector(selector);
const STORAGE_KEY = 'warungku_items_v1';
let items = loadItems();
let toastTimer;

function loadItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter(x => x && typeof x.name === 'string').map((x, i) => ({
      id: String(x.id ?? `item-${i}-${Date.now()}`),
      name: x.name,
      category: String(x.category || 'Lainnya'),
      price: Math.max(0, Number(x.price) || 0),
      stock: Math.max(0, Number(x.stock) || 0),
      note: String(x.note || '')
    }));
  } catch { return []; }
}
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  catch { notify('Penyimpanan penuh. Ekspor data sebagai cadangan.'); }
}
function rupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
}
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function notify(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}
function refreshCategories() {
  const select = $('#categoryFilter'), current = select.value;
  const cats = [...new Set(items.map(x => x.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  select.innerHTML = '<option value="all">Semua kategori</option>' + cats.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
  select.value = cats.includes(current) ? current : 'all';
}
function getVisibleItems() {
  const q = $('#searchInput').value.trim().toLocaleLowerCase('id');
  const cat = $('#categoryFilter').value, sort = $('#sortFilter').value;
  const list = items.filter(x => `${x.name} ${x.category} ${x.note}`.toLocaleLowerCase('id').includes(q) && (cat === 'all' || x.category === cat));
  list.sort((a, b) => {
    if (sort === 'name-desc') return b.name.localeCompare(a.name, 'id');
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price;
    if (sort === 'stock-asc') return a.stock - b.stock;
    return a.name.localeCompare(b.name, 'id');
  });
  return list;
}
function render() {
  refreshCategories();
  const list = getVisibleItems();
  // Desktop table
  $('#itemTable').innerHTML = list.map(x => `<tr>
    <td><span class="item-name">${escapeHTML(x.name)}</span>${x.note ? `<span class="item-note">${escapeHTML(x.note)}</span>` : ''}</td>
    <td><span class="category-pill">${escapeHTML(x.category)}</span></td>
    <td class="price">${rupiah(x.price)}</td>
    <td class="stock ${x.stock <= 5 ? 'low-stock' : ''}">${x.stock}</td>
    <td><div class="row-actions"><button class="action-btn" data-edit="${escapeHTML(x.id)}">Edit</button><button class="action-btn delete" data-delete="${escapeHTML(x.id)}">Hapus</button></div></td>
  </tr>`).join('');
  // Mobile cards: same data and same actions as desktop table
  $('#mobileItems').innerHTML = list.map(x => `<article class="mobile-item-card">
    <div class="mobile-item-top"><div><b class="mobile-item-name">${escapeHTML(x.name)}</b>${x.note ? `<small class="mobile-item-note">${escapeHTML(x.note)}</small>` : ''}</div><span class="category-pill">${escapeHTML(x.category)}</span></div>
    <div class="mobile-item-meta"><div><small>HARGA JUAL</small><strong>${rupiah(x.price)}</strong></div><div><small>STOK</small><strong class="${x.stock <= 5 ? 'low-stock' : ''}">${x.stock} unit</strong></div></div>
    <div class="mobile-item-actions"><button class="action-btn" data-edit="${escapeHTML(x.id)}">Edit barang</button><button class="action-btn delete" data-delete="${escapeHTML(x.id)}">Hapus</button></div>
  </article>`).join('');
  const hasItems = list.length > 0;
  $('#emptyState').style.display = hasItems ? 'none' : 'block';
  $('#desktopTable').style.display = hasItems ? 'table' : 'none';
  $('#mobileItems').style.display = hasItems ? 'grid' : 'none';
  $('#resultCount').textContent = `Menampilkan ${list.length} dari ${items.length} barang`;
  $('#totalItems').textContent = items.length.toLocaleString('id-ID');
  $('#totalStock').textContent = items.reduce((sum, x) => sum + x.stock, 0).toLocaleString('id-ID');
  $('#totalValue').textContent = rupiah(items.reduce((sum, x) => sum + x.price * x.stock, 0));
}
function openForm(item = null) {
  $('#itemForm').reset(); $('#itemId').value = item?.id || '';
  $('#dialogEyebrow').textContent = item ? 'PERBARUI PRODUK' : 'PRODUK BARU';
  $('#dialogTitle').textContent = item ? 'Edit barang' : 'Tambah barang';
  $('#saveBtn').textContent = item ? 'Simpan perubahan' : 'Simpan barang';
  if (item) {
    $('#itemName').value = item.name; $('#itemCategory').value = item.category;
    $('#itemStock').value = item.stock; $('#itemPrice').value = item.price; $('#itemNote').value = item.note || '';
  }
  $('#itemDialog').showModal(); setTimeout(() => $('#itemName').focus(), 50);
}
function closeForm() { $('#itemDialog').close(); }
function handleItemAction(e) {
  const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
  if (edit) { const item = items.find(x => x.id === edit.dataset.edit); if (item) openForm(item); }
  if (del) {
    const item = items.find(x => x.id === del.dataset.delete);
    if (item && confirm(`Hapus barang “${item.name}”?`)) {
      items = items.filter(x => x.id !== item.id); persist(); render(); notify('Barang dihapus.');
    }
  }
}
$('#addBtn').addEventListener('click', () => openForm());
$('#emptyAddBtn').addEventListener('click', () => openForm());
$('#closeDialog').addEventListener('click', closeForm);
$('#cancelDialog').addEventListener('click', closeForm);
$('#itemForm').addEventListener('submit', e => {
  e.preventDefault();
  const id = $('#itemId').value, name = $('#itemName').value.trim(), category = $('#itemCategory').value;
  const stock = Number($('#itemStock').value), price = Number($('#itemPrice').value), note = $('#itemNote').value.trim();
  if (!name || !Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock) || !Number.isFinite(price) || price < 0) { notify('Periksa kembali nama, harga, dan stok barang.'); return; }
  const duplicate = items.some(x => x.name.toLocaleLowerCase('id') === name.toLocaleLowerCase('id') && x.id !== id);
  if (duplicate && !confirm('Nama barang sudah ada. Tetap simpan sebagai barang terpisah?')) return;
  if (id) { items = items.map(x => x.id === id ? { ...x, name, category, stock, price, note } : x); notify('Perubahan barang disimpan.'); }
  else { items.push({ id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), name, category, stock, price, note }); notify('Barang berhasil ditambahkan.'); }
  persist(); render(); closeForm();
});
$('#itemTable').addEventListener('click', handleItemAction);
$('#mobileItems').addEventListener('click', handleItemAction);
$('#searchInput').addEventListener('input', render);
$('#categoryFilter').addEventListener('change', render);
$('#sortFilter').addEventListener('change', render);
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'data-barang-warungku.json'; a.click(); URL.revokeObjectURL(url); notify('Data berhasil diekspor.');
});
$('#importBtn').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed) || !parsed.every(x => x && typeof x.name === 'string' && Number.isFinite(Number(x.price)) && Number.isFinite(Number(x.stock)))) throw new Error('Format tidak sesuai');
    if (!confirm(`Impor ${parsed.length} barang? Data yang ada akan digabung berdasarkan ID/nama.`)) return;
    const map = new Map(items.map(x => [x.id || x.name.toLowerCase(), x]));
    parsed.forEach(x => { const clean = { id: String(x.id || `${Date.now()}-${Math.random()}`), name: x.name, category: x.category || 'Lainnya', price: Number(x.price), stock: Number(x.stock), note: x.note || '' }; map.set(clean.id, clean); });
    items = [...map.values()]; persist(); render(); notify('Data berhasil diimpor.');
  } catch { notify('File tidak valid atau tidak dapat dibaca.'); }
  e.target.value = '';
});
// Repaint if another tab changes this browser's saved inventory.
window.addEventListener('storage', e => { if (e.key === STORAGE_KEY) { items = loadItems(); render(); } });
render();
