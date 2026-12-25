/* Ekranlar. Yalnız kayıt tutar: teşhis, öneri ve korelasyon hesabı yoktur.
   Kullanıcı metni her zaman textContent ile basılır (innerHTML kullanılmaz). */
'use strict';

const TAGS = {
  fermente: 'Fermente', eski_peynir: 'Bekletilmiş peynir', sarkuteri: 'Sucuk / salam', domates: 'Domates',
  patlican_ispanak_avokado: 'Patlıcan / ıspanak / avokado', bekletilmis: 'Dünden kalan / konserve', tatli: 'Tatlı / şeker',
  paketli: 'Paketli', kuruyemis: 'Kuruyemiş', kuru_meyve: 'Kurutulmuş meyve',
};
const MEALS = { kahvalti: 'Kahvaltı', ogle: 'Öğle', aksam: 'Akşam', ara: 'Atıştırma' };
const FLAGS = { antihist: 'Antihistaminik aldım', krem: 'Krem sürdüm', hayvan: 'Hayvanla temas', hasta: 'Hastayım', kozmetik: 'Yeni kozmetik / deterjan' };
const UNITS = ['adet', 'dilim', 'kaşık', 'porsiyon', 'bardak', 'avuç', 'gram'];
const REGIONS = ['Göğüs', 'Boyun', 'Sol dirsek', 'Sağ dirsek', 'Yüz dışı diğer'];
const SEED = [
  ['Yumurta', 'adet', 2, []], ['Taze lor peyniri', 'kaşık', 3, []], ['Zeytin', 'adet', 6, []], ['Ekmek', 'dilim', 2, []],
  ['Salatalık', 'porsiyon', 1, []], ['Zeytinyağı', 'kaşık', 1, []], ['Ceviz', 'adet', 3, ['kuruyemis']], ['Çay', 'bardak', 2, []],
];

const view = document.getElementById('view');
const state = { tab: 'today', date: isoDate(new Date()), meal: 'kahvalti', region: REGIONS[0], lastTouch: 0 };

/* ---------- yardımcılar ---------- */
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return el;
}
function isoDate(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function niceDate(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' }); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function card(title, ...children) { return h('section', { class: 'card' }, title ? h('h2', {}, title) : null, ...children); }
function flash(text) {
  const s = document.getElementById('status');
  s.textContent = text;
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => { s.textContent = ''; }, 2500);
}

async function getDay(date) {
  return (await DB.get('days', date)) || { id: date, date, itch: null, rash: null, sleep: null, stress: null, flags: {}, activeSeconds: 0 };
}
/* Kayıt süresi: iki dokunuş arası 60 saniyeden kısaysa süreye eklenir. */
async function saveDay(change) {
  const day = await getDay(state.date);
  const now = Date.now();
  if (state.lastTouch && now - state.lastTouch < 60000) day.activeSeconds += (now - state.lastTouch) / 1000;
  state.lastTouch = now;
  change(day);
  await DB.put('days', day);
  flash('Kaydedildi');
}

/* ---------- Bugün ---------- */
async function renderToday() {
  const [day, meals, foods, meds, medlogs, settings, photos] = await Promise.all([
    getDay(state.date), DB.all('meals'), DB.all('foods'), DB.all('meds'), DB.all('medlogs'), DB.get('settings', 'main'), DB.all('photos'),
  ]);
  const out = [];
  const today = isoDate(new Date());

  out.push(h('div', { class: 'card row between' },
    h('button', { class: 'small', 'aria-label': 'Önceki gün', onclick: () => go(addDays(state.date, -1)) }, '‹'),
    h('strong', {}, state.date === today ? 'Bugün, ' + niceDate(state.date) : niceDate(state.date)),
    h('button', { class: 'small', 'aria-label': 'Sonraki gün', disabled: state.date >= today, onclick: () => go(addDays(state.date, 1)) }, '›')));

  /* Günlük fotoğraf hatırlatması: seçili günde en az bir fotoğraf var mı. */
  const shots = photos.filter(p => p.date === state.date);
  out.push(h('div', { class: 'card row between' },
    h('div', { class: 'grow' },
      h('strong', {}, shots.length ? 'Fotoğraf çekildi ✓' : 'Fotoğraf henüz çekilmedi'),
      h('div', { class: 'muted' }, shots.length
        ? [...new Set(shots.map(p => p.region))].join(', ')
        : 'Günde bir kez, krem sürmeden önce.')),
    state.date === today ? h('button', { class: shots.length ? '' : 'primary', onclick: () => { state.tab = 'photos'; render(); window.scrollTo(0, 0); } },
      shots.length ? 'Bir tane daha' : 'Fotoğraf çek') : null));

  const scale = (key, max, cls) => h('div', { class: 'scale ' + cls },
    Array.from({ length: max + 1 }, (_, i) => h('button', {
      class: day[key] === i ? 'on' : '', 'aria-pressed': String(day[key] === i),
      onclick: async () => { await saveDay(d => { d[key] = i; }); render(); },
    }, String(i))));
  out.push(card('Kaşıntı (0 yok, 10 çok)', scale('itch', 10, '')));
  out.push(card('Döküntü (0 yok, 1 az, 2 orta, 3 yaygın)', scale('rash', 3, 'four')));

  const active = meds.filter(m => (!m.start || m.start <= state.date) && (!m.end || m.end >= state.date));
  if (active.length) {
    const taken = m => medlogs.some(l => l.id === `${state.date}|${m.id}`);
    const setTaken = (m, on) => {
      const id = `${state.date}|${m.id}`;
      return on ? DB.put('medlogs', { id, date: state.date, medId: m.id }) : DB.del('medlogs', id);
    };
    out.push(card('İlaç ve takviye',
      active.length > 1 && !active.every(taken) ? h('button', { class: 'primary', onclick: async () => {
        for (const m of active) await setTaken(m, true);
        await saveDay(() => {});
        render();
      } }, 'Hepsini aldım') : null,
      active.map(m => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: taken(m), onchange: async e => {
          await setTaken(m, e.target.checked);
          await saveDay(() => {});
          render();
        } }),
        h('span', {}, [m.name, m.dose, m.when].filter(Boolean).join(' · '))))));
  }

  out.push(mealCard(meals, foods, settings));

  /* Uyku: ilk dokunuş 7 saat yazar, sonrakiler yarım saat değiştirir. */
  const sleepStep = delta => async () => {
    await saveDay(d => { d.sleep = d.sleep === null ? 7 : Math.min(24, Math.max(0, d.sleep + delta)); });
    render();
  };
  const sleep = h('div', { class: 'row between' },
    h('div', { class: 'grow' }, h('div', {}, 'Uyku'), h('div', { class: 'muted' }, day.sleep === null ? 'girilmedi' : `${String(day.sleep).replace('.', ',')} saat`)),
    day.sleep === null ? null : h('button', { class: 'small', onclick: async () => { await saveDay(d => { d.sleep = null; }); render(); } }, 'Sil'),
    h('button', { class: 'small', 'aria-label': 'Uyku azalt', onclick: sleepStep(-0.5) }, '−'),
    h('button', { class: 'small', 'aria-label': 'Uyku artır', onclick: sleepStep(0.5) }, '+'));
  /* Stres: seçili sayıya tekrar dokunmak kaydı siler. */
  const stress = h('div', { class: 'scale' }, Array.from({ length: 11 }, (_, i) => h('button', {
    class: day.stress === i ? 'on' : '', 'aria-label': 'Stres ' + i, 'aria-pressed': String(day.stress === i),
    onclick: async () => { await saveDay(d => { d.stress = d.stress === i ? null : i; }); render(); },
  }, String(i))));
  out.push(card('Diğer etkenler',
    Object.entries(FLAGS).map(([k, label]) => h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: !!day.flags[k], onchange: e => saveDay(d => { d.flags[k] = e.target.checked; }) }), label)),
    sleep,
    h('p', { class: 'muted' }, 'Stres (0 yok, 10 çok)'), stress));
  return out;
}

function mealCard(meals, foods, settings) {
  const mealId = `${state.date}|${state.meal}`;
  const meal = meals.find(m => m.id === mealId) || { id: mealId, date: state.date, type: state.meal, items: [] };
  const usual = (settings && settings.usual && settings.usual[state.meal]) || null;

  const write = async items => {
    if (items.length) await DB.put('meals', { ...meal, items });
    else await DB.del('meals', meal.id);
    await saveDay(() => {});
    render();
  };
  /* Aynı besin zaten varsa miktarı artar. Etiket ve ad öğeye kopyalanır: besin sonradan silinse de geçmiş bozulmaz. */
  const add = (base, incoming) => {
    const items = base.map(i => ({ ...i }));
    for (const inc of incoming) {
      const same = items.find(i => i.name === inc.name && i.unit === inc.unit);
      if (same) same.qty += inc.qty; else items.push({ ...inc });
    }
    return items;
  };

  const yesterday = meals.find(m => m.id === `${addDays(state.date, -1)}|${state.meal}`);
  const quick = h('div', { class: 'row' },
    usual && !meal.items.length ? h('button', { class: 'primary grow', onclick: () => write(usual) }, 'Her zamanki') : null,
    yesterday && !meal.items.length ? h('button', { class: 'grow', onclick: () => write(yesterday.items) }, 'Dünkü gibi') : null,
    meal.items.length ? h('button', { class: 'grow', onclick: async () => {
      const s = (await DB.get('settings', 'main')) || { id: 'main' };
      s.usual = { ...s.usual, [state.meal]: meal.items };
      await DB.put('settings', s);
      flash('"Her zamanki" kaydedildi');
      render();
    } }, 'Bunu "her zamanki" yap') : null);

  const list = meal.items.map((it, idx) => {
    const step = it.unit === 'gram' ? 10 : 1;
    const change = delta => write(meal.items.map((x, i) => i === idx ? { ...x, qty: x.qty + delta } : x).filter(x => x.qty > 0));
    return h('div', { class: 'item row between' },
      h('div', { class: 'grow' }, h('div', {}, it.name), h('div', { class: 'muted' }, `${it.qty} ${it.unit}`)),
      h('button', { class: 'small', 'aria-label': it.name + ' azalt', onclick: () => change(-step) }, '−'),
      h('button', { class: 'small', 'aria-label': it.name + ' artır', onclick: () => change(step) }, '+'));
  });

  const chips = h('div', { class: 'row' }, [...foods].sort((a, b) => a.name.localeCompare(b.name, 'tr')).map(f =>
    h('button', { onclick: () => write(add(meal.items, [{ name: f.name, unit: f.unit, qty: f.qty, tags: f.tags }])) }, f.name)));

  const name = h('input', { type: 'text', maxLength: 60, placeholder: 'örnek: menemen' });
  const unit = h('select', {}, UNITS.map(u => h('option', { value: u }, u)));
  const qty = h('input', { type: 'number', inputMode: 'decimal', min: 0.5, step: 0.5, value: 1 });
  const boxes = Object.entries(TAGS).map(([k, label]) => ({ k, input: h('input', { type: 'checkbox' }), label }));
  const newFood = h('details', {}, h('summary', {}, '+ Yeni besin'),
    h('label', { class: 'field' }, 'Adı', name),
    h('div', { class: 'row' }, h('label', { class: 'field grow' }, 'Miktar', qty), h('label', { class: 'field grow' }, 'Birim', unit)),
    h('div', { class: 'muted' }, 'İçinde hangisi var?'),
    boxes.map(b => h('label', { class: 'check' }, b.input, b.label)),
    h('button', { class: 'primary', onclick: async () => {
      const n = name.value.trim();
      const q = Number(qty.value);
      if (!n || !(q > 0)) { flash('Ad ve miktar gerekli'); return; }
      const food = { name: n, unit: unit.value, qty: q, tags: boxes.filter(b => b.input.checked).map(b => b.k) };
      const existing = foods.find(f => f.name.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'));
      await DB.put('foods', { id: existing ? existing.id : uid(), ...food });
      await write(add(meal.items, [food]));
    } }, 'Ekle'));

  return card('Ne yedin?',
    h('div', { class: 'scale four' }, Object.entries(MEALS).map(([k, label]) =>
      h('button', { class: state.meal === k ? 'on' : '', onclick: () => { state.meal = k; render(); } }, label))),
    h('p', {}), quick, list, h('p', { class: 'muted' }, 'Eklemek için dokun:'), chips, newFood);
}

/* ---------- Fotoğraf ---------- */
function shrink(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = h('canvas', { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Fotoğraf okunamadı')); };
    img.src = url;
  });
}

async function renderPhotos() {
  const all = (await DB.all('photos')).filter(p => p.region === state.region).sort((a, b) => a.takenAt.localeCompare(b.takenAt));
  const region = h('select', { onchange: e => { state.region = e.target.value; render(); } },
    REGIONS.map(r => h('option', { value: r, selected: r === state.region }, r)));
  const file = h('input', { type: 'file', accept: 'image/*', onchange: async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = await shrink(f);
      await DB.put('photos', { id: uid(), date: isoDate(new Date()), takenAt: new Date().toISOString(), region: state.region, data });
      flash('Fotoğraf kaydedildi');
      render();
    } catch (err) { flash(err.message); }
  } });
  const last = all[all.length - 1];
  const out = [card('Yeni fotoğraf',
    h('label', { class: 'field' }, 'Bölge', region),
    h('p', { class: 'muted' }, 'Aynı saat, aynı ışık, aynı mesafe. Yüzün görünmesin.' + (last ? ' Aşağıdaki son fotoğrafın açısından çek.' : '')),
    h('label', { class: 'filebtn' }, 'Fotoğraf çek veya seç', file))];

  if (all.length) {
    const pick = (p, onPick) => h('select', { onchange: e => onPick(all[Number(e.target.value)]) },
      all.map((x, i) => h('option', { value: i, selected: x === p },
        niceDate(x.date) + ' ' + new Date(x.takenAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }))));
    const side = initial => {
      const img = h('img', { class: 'photo', src: initial.data, alt: state.region + ' fotoğrafı' });
      let current = initial;
      const remove = h('button', { onclick: async () => {
        if (!confirm(niceDate(current.date) + ' fotoğrafı silinsin mi? Geri alınamaz.')) return;
        await DB.del('photos', current.id);
        render();
      } }, 'Sil');
      return h('div', {}, pick(initial, p => { current = p; img.src = p.data; }), img, remove);
    };
    out.push(card(all.length > 1 ? 'Karşılaştır (ilk ve son)' : 'Son fotoğraf',
      h('div', { class: all.length > 1 ? 'compare' : '' }, all.length > 1 ? side(all[0]) : null, side(last))));
  }
  return out;
}

/* ---------- İlaçlar ---------- */
async function renderMeds() {
  const meds = await DB.all('meds');
  const input = props => h('input', { type: 'text', maxLength: 80, ...props });
  const name = input({});
  const dose = input({ placeholder: 'doktorun yazdığı gibi' });
  const when = input({ placeholder: 'örnek: sabah, tok' });
  const start = input({ type: 'date', value: isoDate(new Date()) });
  const end = input({ type: 'date' });
  const out = [card('Ekle',
    h('label', { class: 'field' }, 'İlaç / takviye adı', name), h('label', { class: 'field' }, 'Doz', dose),
    h('label', { class: 'field' }, 'Ne zaman', when), h('label', { class: 'field' }, 'Başlangıç', start),
    h('label', { class: 'field' }, 'Bitiş (yoksa boş)', end),
    h('button', { class: 'primary', onclick: async () => {
      if (!name.value.trim()) { flash('Ad gerekli'); return; }
      await DB.put('meds', { id: uid(), name: name.value.trim(), dose: dose.value.trim(), when: when.value.trim(), start: start.value, end: end.value });
      flash('Eklendi');
      render();
    } }, 'Listeye ekle'),
    h('p', { class: 'muted' }, 'Bu liste yalnız kayıt tutar. Doz ve etkileşim için doktoruna veya eczacına sor.'))];

  if (meds.length) {
    out.push(card('Listem', meds.map(m => h('div', { class: 'item' },
      h('strong', {}, m.name),
      h('div', { class: 'muted' }, [m.dose, m.when, m.start && 'başlangıç ' + niceDate(m.start), m.end && 'bitiş ' + niceDate(m.end)].filter(Boolean).join(' · ')),
      h('div', { class: 'row' },
        h('button', { disabled: !!m.end && m.end < isoDate(new Date()), onclick: async () => { await DB.put('meds', { ...m, end: addDays(isoDate(new Date()), -1) }); render(); } }, 'Bıraktım'),
        h('button', { onclick: async () => {
          if (!confirm(m.name + ' listeden silinsin mi? Geri alınamaz.')) return;
          await DB.del('meds', m.id);
          render();
        } }, 'Sil'))))));
  }
  return out;
}

/* ---------- Geçmiş ---------- */
async function renderHistory() {
  const [days, meals] = await Promise.all([DB.all('days'), DB.all('meals')]);
  if (!days.length) return [card(null, h('p', {}, 'Henüz kayıt yok.'))];
  return [card('Son 28 kayıt', days.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 28).map(d => {
    const items = meals.filter(m => m.date === d.date).flatMap(m => m.items);
    const tags = [...new Set(items.flatMap(i => i.tags || []))].map(t => TAGS[t]).filter(Boolean);
    const flags = Object.keys(FLAGS).filter(k => d.flags[k]).map(k => FLAGS[k]);
    return h('div', { class: 'item', onclick: () => { state.tab = 'today'; go(d.date); } },
      h('div', { class: 'row between' }, h('strong', {}, niceDate(d.date)), h('span', { class: 'muted' }, `kaşıntı ${d.itch ?? '-'} · döküntü ${d.rash ?? '-'}`)),
      h('div', { class: 'muted' }, [...new Set(items.map(i => i.name))].join(', ')),
      h('div', { class: 'row' }, [...tags, ...flags].map(t => h('span', { class: 'tag' }, t))),
      d.activeSeconds >= 1 ? h('div', { class: 'muted' }, `kayıt süresi yaklaşık ${Math.round(d.activeSeconds)} sn`) : null);
  }))];
}

/* ---------- Yedek ---------- */
function download(file, fileName) {
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function doExport() {
  const backup = await DB.exportAll();
  const fileName = `cilt-takip-yedek-${isoDate(new Date())}.json`;
  const file = new File([JSON.stringify(backup)], fileName, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) {
      if (e.name === 'AbortError') return; // kullanıcı vazgeçti
      download(file, fileName);
    }
  } else {
    download(file, fileName);
  }
  const s = (await DB.get('settings', 'main')) || { id: 'main' };
  s.lastBackup = isoDate(new Date());
  await DB.put('settings', s);
  render();
}

async function renderBackup() {
  const s = await DB.get('settings', 'main');
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async e => {
    const f = e.target.files[0];
    if (!f) return;
    if (!confirm('Bu telefondaki kayıtların tamamı yedekteki ile değişecek. Devam edilsin mi?')) { e.target.value = ''; return; }
    try {
      await DB.importAll(JSON.parse(await f.text()));
      flash('Yedek yüklendi');
    } catch (err) { alert('Yüklenemedi: ' + err.message); }
    render();
  } });
  return [
    card('Yedek al',
      h('p', {}, 'Kayıtların yalnız bu telefonda durur. Haftada bir yedek al.'),
      h('p', { class: 'muted' }, s && s.lastBackup ? 'Son yedek: ' + niceDate(s.lastBackup) : 'Henüz yedek alınmadı.'),
      h('p', { class: 'muted' }, 'Yedek dosyasında fotoğrafların ve sağlık bilgin var; kimseyle paylaşma.'),
      h('button', { class: 'primary', onclick: doExport }, 'Yedeği dışarı al')),
    card('Yedekten yükle', h('label', { class: 'filebtn' }, 'Yedek dosyası seç', file)),
    card('Her şeyi sil', h('button', { onclick: async () => {
      if (!confirm('Tüm kayıtlar ve fotoğraflar silinecek. Geri alınamaz. Emin misin?')) return;
      await DB.wipe();
      render();
    } }, 'Tüm verimi sil')),
    card(null, h('p', { class: 'muted' }, 'Bu uygulama doktorluk yapmaz. Nefes darlığı veya dudak, dil, boğaz şişmesinde 112\'yi ara.')),
  ];
}

/* ---------- gezinme ---------- */
const TABS = {
  today: ['Bugün', renderToday], photos: ['Fotoğraf', renderPhotos], meds: ['İlaçlar', renderMeds],
  history: ['Geçmiş', renderHistory], backup: ['Yedek', renderBackup],
};
let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  const [title, fn] = TABS[state.tab];
  const nodes = await fn();
  if (seq !== renderSeq) return;
  document.getElementById('title').textContent = title;
  view.replaceChildren(...nodes);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
}
function go(date) { state.date = date; state.lastTouch = 0; render(); }

async function start() {
  if (!(await DB.get('settings', 'main'))) {
    for (const [i, [name, unit, qty, tags]] of SEED.entries()) await DB.put('foods', { id: 'seed' + i, name, unit, qty, tags });
    await DB.put('settings', { id: 'main', usual: {} });
  }
  document.querySelector('nav').addEventListener('click', e => {
    const tab = e.target.dataset.tab;
    if (tab) { state.tab = tab; render(); window.scrollTo(0, 0); }
  });
  /* Uygulama açık kalıp gün değiştiyse, "bugün"e bakan ekran yeni güne geçer. Geçmiş bir gün seçiliyse dokunulmaz. */
  let today = isoDate(new Date());
  document.addEventListener('visibilitychange', () => {
    const now = isoDate(new Date());
    if (document.hidden || now === today) return;
    const wasToday = state.date === today;
    today = now;
    if (!wasToday) return;
    state.date = now;
    state.lastTouch = 0;
    if (state.tab === 'today') render();
  });
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  render();
}
start();
