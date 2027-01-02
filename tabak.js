/* Tabak fotoğrafından besin listesi. Yalnız bu özellikte bir fotoğraf telefondan çıkar:
   ayrı aydınlatma ve açık rıza olmadan gönderilmez. Fotoğraf telefonda da kaydedilmez. */
'use strict';

/* Sunucu adresi index.html'deki connect-src'de de yazılı. */
const TABAK_URL = location.hostname === 'localhost' ? 'http://localhost:8787' : 'https://tabak-production-1044656d.up.railway.app';
const TABAK_VERSION = '0.1';
const TABAK_METIN = [
  'Veri sorumlusu: Mehmet Hilmi Ak, Kerem Sk., Üsküdar, İstanbul, info@skeylap.com.',
  'Seçtiğiniz yemek fotoğrafı, içindeki besinleri ve yaklaşık miktarlarını çıkarmak için sunucumuza (Railway) ve oradan yapay zekâ hizmeti Claude\'a (Anthropic, ABD) gönderilir. Bu bir yurt dışı aktarımdır. Hukuki sebep: açık rıza.',
  'Sunucumuz fotoğrafı saklamaz; yalnız model, maliyet ve süre kaydı tutar. Anthropic kendi saklama kurallarını uygular.',
  'Fotoğrafta yüz, isim ya da belge görünmesin. Haklarınız ve başvuru yolu Ayarlar\'daki Aydınlatma Metni\'ndedir.',
];

const kcalText = item => item.perKcal ? ` · yaklaşık ${Math.round(item.perKcal * item.qty)} kcal` : '';

async function analyzePlate(file, code) {
  const taken = await takenTime(file);
  const data = (await shrink(file, 1024)).split(',')[1];
  let res;
  try {
    res = await fetch(TABAK_URL + '/tabak', { method: 'POST', headers: { 'content-type': 'application/json', 'x-kod': code }, body: JSON.stringify({ data }) });
  } catch { throw new Error('Sunucuya ulaşılamadı. İnternetini kontrol et.'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.hata || 'Analiz yapılamadı'), { status: res.status });
  const items = (body.kalemler || []).filter(k => k.ad && k.gram > 0).map(k => ({
    name: String(k.ad).slice(0, 60), unit: 'gram', qty: Math.round(k.gram), tags: (k.etiketler || []).filter(t => TAGS[t]),
    perKcal: k.kalori > 0 ? k.kalori / k.gram : 0, at: (taken || new Date()).toISOString(),
  }));
  if (!items.length) throw new Error('Fotoğrafta yiyecek bulunamadı.');
  return items;
}

/* Öğün kartındaki kutu. onSave seçilen besinleri öğüne yazar. */
function plateBox(mealId, onSave) {
  if (!TABAK_URL) return null;
  const box = h('div', {});
  const draw = async () => {
    const saved = (await DB.get('settings', 'tabak')) || { id: 'tabak' };
    const plate = state.plate && state.plate.mealId === mealId ? state.plate : null;
    if (plate && plate.items) return box.replaceChildren(review(plate));
    if (plate && plate.busy) return box.replaceChildren(h('p', { class: 'muted' }, 'Tabak inceleniyor…'));
    if (saved.version !== TABAK_VERSION) {
      const agree = h('input', { type: 'checkbox' });
      return box.replaceChildren(h('details', {}, h('summary', {}, '📷 Tabağı çek'),
        TABAK_METIN.map(t => h('p', { class: 'muted' }, t)),
        h('label', { class: 'check' }, agree, h('span', {}, 'Yemek fotoğrafımın analiz için yurt dışındaki hizmete gönderilmesine açık rıza veriyorum.')),
        h('button', { class: 'primary', onclick: async () => {
          if (!agree.checked) { flash('Kutuyu işaretle'); return; }
          await DB.put('settings', { ...saved, version: TABAK_VERSION, consentAt: new Date().toISOString() });
          draw();
        } }, 'Devam et')));
    }
    if (!saved.code) {
      const code = h('input', { type: 'password', autocomplete: 'off', maxLength: 100 });
      return box.replaceChildren(h('label', { class: 'field' }, 'Tabak analizi erişim kodu', code),
        h('button', { class: 'primary', onclick: async () => {
          if (!code.value.trim()) return;
          await DB.put('settings', { ...saved, code: code.value.trim() });
          draw();
        } }, 'Kodu kaydet'));
    }
    const file = h('input', { type: 'file', accept: 'image/*', onchange: async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      state.plate = { mealId, busy: true };
      draw();
      try {
        state.plate = { mealId, items: await analyzePlate(f, saved.code) };
      } catch (err) {
        state.plate = null;
        if (err.status === 401) await DB.put('settings', { ...saved, code: '' });
        alert(err.message);
      }
      render();
    } });
    box.replaceChildren(h('label', { class: 'filebtn' }, '📷 Tabağı çek', file),
      h('button', { class: 'small', onclick: async () => {
        if (!confirm('Fotoğraf gönderme rızan geri alınsın mı?')) return;
        await DB.put('settings', { ...saved, version: '', withdrawnAt: new Date().toISOString() });
        draw();
      } }, 'Rızayı geri al'));
  };
  const review = plate => {
    const rows = plate.items.map(item => {
      const keep = h('input', { type: 'checkbox', checked: true });
      const note = h('div', { class: 'muted' }, 'gram' + kcalText(item));
      const gram = h('input', { type: 'number', inputMode: 'decimal', min: 1, value: item.qty, 'aria-label': item.name + ' gram',
        oninput: () => { item.qty = Number(gram.value); note.textContent = 'gram' + kcalText(item); } });
      return { item, keep, node: h('div', { class: 'item' }, h('label', { class: 'check' }, keep, h('strong', {}, item.name)), gram, note) };
    });
    return h('div', {}, h('p', { class: 'muted' }, 'Tahmindir. Yanlışları kaldır, gramı düzelt.'), rows.map(r => r.node),
      h('button', { class: 'primary', onclick: async () => {
        const chosen = rows.filter(r => r.keep.checked && r.item.qty > 0).map(r => r.item);
        state.plate = null;
        if (chosen.length) await onSave(chosen); else render();
      } }, 'Kaydet'),
      h('button', { onclick: () => { state.plate = null; render(); } }, 'Vazgeç'));
  };
  draw();
  return box;
}
