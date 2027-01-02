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
/* Eski kayıtlar adla eşleşir: var olan adlar değiştirilmez. */
const sides = names => names.flatMap(n => ['Sol ' + n, 'Sağ ' + n]);
const REGION_GROUPS = [
  ['Gövde', ['Göğüs', 'Boyun', 'Ense', 'Karın', 'Sırt', 'Bel', 'Kalça']],
  ['Kollar', sides(['omuz', 'üst kol', 'dirsek', 'ön kol', 'el bileği', 'el'])],
  ['Bacaklar', sides(['uyluk', 'diz', 'diz arkası', 'baldır', 'ayak bileği', 'ayak'])],
  ['Diğer', ['Yüz dışı diğer']],
];
const REGIONS = REGION_GROUPS.flatMap(([, list]) => list);
/* [ad, birim, miktar, etiketler, öğünler]. İlk 8 satırın sırası değişmez: kimlikleri seed0-seed7. */
const SEED = [
  ['Yumurta', 'adet', 2, [], ['kahvalti']], ['Taze lor peyniri', 'kaşık', 3, [], ['kahvalti']], ['Zeytin', 'adet', 6, [], ['kahvalti']],
  ['Ekmek', 'dilim', 2, [], ['kahvalti', 'ogle', 'aksam']], ['Salatalık', 'porsiyon', 1, [], ['kahvalti']],
  ['Zeytinyağı', 'kaşık', 1, [], ['kahvalti', 'ogle', 'aksam']], ['Ceviz', 'adet', 3, ['kuruyemis'], ['kahvalti', 'ara']],
  ['Çay', 'bardak', 2, [], ['kahvalti', 'ara']],
  ['Domates', 'adet', 1, ['domates'], ['kahvalti', 'ogle', 'aksam']],
  ['Çorba', 'porsiyon', 1, [], ['ogle', 'aksam']], ['Tavuk', 'porsiyon', 1, [], ['ogle', 'aksam']],
  ['Kırmızı et', 'porsiyon', 1, [], ['ogle', 'aksam']], ['Balık', 'porsiyon', 1, [], ['ogle', 'aksam']],
  ['Sebze yemeği', 'porsiyon', 1, [], ['ogle', 'aksam']], ['Kuru baklagil', 'porsiyon', 1, [], ['ogle', 'aksam']],
  ['Pilav', 'porsiyon', 1, [], ['ogle', 'aksam']], ['Makarna', 'porsiyon', 1, [], ['ogle', 'aksam']],
  ['Salata', 'porsiyon', 1, [], ['ogle', 'aksam']], ['Yoğurt', 'porsiyon', 1, ['fermente'], ['ogle', 'aksam']],
  ['Meyve', 'porsiyon', 1, [], ['ara']], ['Kahve', 'bardak', 1, [], ['ara']],
  ['Bisküvi', 'adet', 3, ['paketli', 'tatli'], ['ara']], ['Çikolata', 'porsiyon', 1, ['paketli', 'tatli'], ['ara']],
  /* Yeni besinler yalnız sona eklenir: kimlik sıra numarasından gelir. */
  ...[['Beyaz peynir', 'dilim', 2], ['Kaşar', 'dilim', 2, ['eski_peynir']], ['Bal', 'kaşık', 1, ['tatli']], ['Reçel', 'kaşık', 1, ['tatli']],
    ['Tereyağı', 'kaşık', 1], ['Simit', 'adet', 1], ['Sucuk', 'dilim', 4, ['sarkuteri']], ['Menemen', 'porsiyon', 1, ['domates']],
    ['Börek', 'dilim', 1], ['Poğaça', 'adet', 1], ['Tahin pekmez', 'kaşık', 2, ['tatli']], ['Biber', 'adet', 1], ['Süt', 'bardak', 1],
    ['Mercimek çorbası', 'porsiyon', 1], ['Köfte', 'adet', 4], ['Kuru fasulye', 'porsiyon', 1], ['Döner', 'porsiyon', 1], ['Ayran', 'bardak', 1, ['fermente']],
    ['Tost', 'adet', 1], ['Lahmacun', 'adet', 2], ['Pide', 'porsiyon', 1], ['Nohut', 'porsiyon', 1], ['Mantı', 'porsiyon', 1], ['Bulgur', 'porsiyon', 1],
    ['Dolma', 'adet', 4], ['Karnıyarık', 'porsiyon', 1, ['patlican_ispanak_avokado']], ['Turşu', 'porsiyon', 1, ['fermente']], ['Cacık', 'porsiyon', 1, ['fermente']],
    ['Tatlı', 'porsiyon', 1, ['tatli']], ['Fındık', 'avuç', 1, ['kuruyemis']], ['Kola', 'bardak', 1, ['tatli', 'paketli']], ['Cips', 'porsiyon', 1, ['paketli']],
    ['Dondurma', 'porsiyon', 1, ['tatli']], ['Kuru meyve', 'avuç', 1, ['kuru_meyve']], ['Gofret', 'adet', 1, ['tatli', 'paketli']], ['Kek', 'dilim', 1, ['tatli']],
  ].map(([name, unit, qty, tags = []]) => [name, unit, qty, tags]),
];
const SEED_VERSION = 3;
/* Öğün menüsü, gösterim sırasıyla. İlk MENU_TOP tanesi hemen görünür, kalanı "Tümü" ile. */
const MENU_TOP = 12;
const MENU = Object.fromEntries(Object.entries({
  kahvalti: 'Zeytin,Beyaz peynir,Domates,Salatalık,Yumurta,Ekmek,Çay,Kaşar,Bal,Reçel,Tereyağı,Simit,Sucuk,Menemen,Börek,Poğaça,Tahin pekmez,Biber,Taze lor peyniri,Süt,Zeytinyağı,Ceviz',
  ogle: 'Salata,Mercimek çorbası,Yoğurt,Tavuk,Pilav,Ekmek,Köfte,Kuru fasulye,Sebze yemeği,Makarna,Döner,Ayran,Tost,Lahmacun,Pide,Nohut,Börek,Mantı,Çorba,Domates,Kırmızı et,Balık,Kuru baklagil,Zeytinyağı',
  aksam: 'Salata,Pilav,Mercimek çorbası,Tavuk,Köfte,Kuru fasulye,Sebze yemeği,Yoğurt,Ekmek,Makarna,Kırmızı et,Balık,Nohut,Bulgur,Dolma,Mantı,Karnıyarık,Turşu,Cacık,Tatlı,Çorba,Domates,Kuru baklagil,Zeytinyağı',
  ara: 'Çay,Kahve,Meyve,Bisküvi,Ceviz,Fındık,Çikolata,Kola,Cips,Dondurma,Kuru meyve,Gofret,Kek,Ayran',
}).map(([meal, names]) => [meal, names.split(',')]));

const RASH = ['Yok', 'Az', 'Orta', 'Yaygın'];
/* Stres üç düğmeyle girilir; eski 0-10 kayıtları aynı aralıklara düşer. */
const STRESS = [['Az', 2, '🙂'], ['Orta', 5, '😐'], ['Çok', 8, '😣']];
const stressName = v => STRESS[v <= 3 ? 0 : v <= 6 ? 1 : 2][0];
const ICONS = {
  'Yumurta': '🥚', 'Taze lor peyniri': '🧀', 'Zeytin': '🫒', 'Ekmek': '🍞', 'Salatalık': '🥒', 'Zeytinyağı': '🫗', 'Ceviz': '🌰', 'Çay': '🫖',
  'Domates': '🍅', 'Çorba': '🥣', 'Tavuk': '🍗', 'Kırmızı et': '🥩', 'Balık': '🐟', 'Sebze yemeği': '🥦', 'Kuru baklagil': '🫘', 'Pilav': '🍚',
  'Makarna': '🍝', 'Beyaz peynir': '🧀', 'Kaşar': '🧀', 'Bal': '🍯', 'Reçel': '🍓', 'Tereyağı': '🧈', 'Simit': '🥯', 'Sucuk': '🌭', 'Menemen': '🍳',
  'Börek': '🥟', 'Poğaça': '🥐', 'Tahin pekmez': '🥄', 'Biber': '🫑', 'Süt': '🥛', 'Mercimek çorbası': '🥣', 'Köfte': '🧆', 'Kuru fasulye': '🫘',
  'Döner': '🥙', 'Ayran': '🥛', 'Tost': '🥪', 'Lahmacun': '🫓', 'Pide': '🫓', 'Nohut': '🫘', 'Mantı': '🥟', 'Bulgur': '🍚', 'Dolma': '🫑',
  'Karnıyarık': '🍆', 'Turşu': '🥒', 'Cacık': '🥒', 'Tatlı': '🍰', 'Fındık': '🌰', 'Kola': '🥤', 'Cips': '🍟', 'Dondurma': '🍨', 'Kuru meyve': '🍇',
  'Gofret': '🍫', 'Kek': '🧁', 'Salata': '🥗', 'Yoğurt': '🥛', 'Meyve': '🍎', 'Kahve': '☕', 'Bisküvi': '🍪', 'Çikolata': '🍫',
};

/* Sayılamayan besinlerde "az/çok" yerine ölçünün kendisi seçilir. Ortadaki değer varsayılandır.
   ml ve gram karşılıkları yaklaşık öneridir, doğrulanmadı. */
const MEASURES = {};
for (const [names, unit, options, hint] of [
  ['Çorba,Mercimek çorbası', 'kase', [0.5, 1, 2], '1 kase yaklaşık 250 ml'],
  ['Çay,Kahve,Süt,Ayran,Kola', 'bardak', [0.5, 1, 2], '1 bardak yaklaşık 200 ml'],
  ['Yoğurt,Cacık', 'kase', [0.5, 1, 2], '1 kase yaklaşık 200 g'],
  ['Pilav,Makarna,Bulgur,Mantı', 'kaşık', [3, 6, 10], '1 yemek kaşığı yaklaşık 20-25 g'],
  ['Sebze yemeği,Kuru fasulye,Kuru baklagil,Nohut,Salata,Menemen', 'tabak', [0.5, 1, 2], '1 tabak yaklaşık 200 g'],
  ['Tavuk,Kırmızı et,Balık,Döner', 'avuç içi', [0.5, 1, 2], '1 avuç içi yaklaşık 90-100 g'],
]) for (const name of names.split(',')) MEASURES[name] = { unit, options, hint };
const amount = n => n === 0.5 ? '½' : String(n).replace('.', ',');

const view = document.getElementById('view');
const state = { tab: 'today', date: isoDate(new Date()), meal: 'kahvalti', search: '', all: false, aydinlatmaRead: null, open: null, region: REGIONS[0], lastTouch: 0 };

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

  const shots = photos.filter(p => p.date === state.date);
  const details = {};

  const lastWeek = Array.from({ length: 7 }, (_, i) => addDays(state.date, i - 6));
  const history = new Map((await DB.all('days')).map(d => [d.date, d]));
  /* Kaşıntı ve döküntü ekranı: büyük puan, dünle fark, son 7 gün, sıradaki adım. */
  const scoreScreen = ({ key, max, cls, color, title, word, cols, note, next, nextLabel }) => {
    const value = day[key];
    const before = history.get(addDays(state.date, -1))?.[key] ?? null;
    const diff = value === null || before === null ? null : value - before;
    const trend = diff === null ? null : diff === 0 ? 'dünle aynı' : `dünden ${Math.abs(diff)} ${diff > 0 ? 'fazla' : 'az'}`;
    return h('div', {},
      h('div', { class: 'hero ' + color }, h('div', {}, title), value === null ? null : h('div', { class: 'big' }, String(value)),
        h('div', {}, value === null ? 'Aşağıdan seç' : [word(value), trend].filter(Boolean).join(' · '))),
      h('div', { class: 'card' },
        h('div', { class: 'scale ' + cls }, Array.from({ length: max + 1 }, (_, i) => h('button', {
          class: value === i ? 'on' : '', 'aria-pressed': String(value === i),
          onclick: async () => { await saveDay(d => { d[key] = i; }); render(); },
        }, String(i)))),
        note ? h('p', { class: 'muted' }, note) : null),
      h('div', { class: 'card' }, h('div', { class: 'muted' }, 'Son 7 gün'),
        h('div', { class: 'chart ' + color }, lastWeek.map(date => {
          const v = history.get(date)?.[key] ?? null;
          const bar = h('span', { class: date === state.date ? 'now' : '' });
          bar.style.height = v === null ? '2px' : `${8 + v / max * 92}%`;
          return h('div', {}, h('small', {}, v === null ? '' : String(v)), h('div', { class: 'track' }, bar), h('small', {}, String(Number(date.slice(8)))));
        }))),
      h('button', { class: 'primary wide', onclick: () => openCard(next) }, nextLabel));
  };
  details.itch = scoreScreen({ key: 'itch', max: 10, cls: 'four', color: 'coral', title: 'Kaşıntı (0 yok, 10 çok)',
    word: v => v === 0 ? 'Yok' : v <= 3 ? 'Az' : v <= 6 ? 'Orta' : 'Çok', next: 'rash', nextLabel: 'Sıradaki: döküntü' });
  details.rash = scoreScreen({ key: 'rash', max: 3, cls: 'four', color: 'pink', title: 'Döküntü (son 24 saatteki kabarıklık)',
    word: v => RASH[v], note: '0 yok · 1 az (20\'den az) · 2 orta (20-50) · 3 yaygın (50\'den fazla ya da birleşmiş geniş alanlar)',
    next: 'meal', nextLabel: 'Sıradaki: yemek' });

  const active = meds.filter(m => (!m.start || m.start <= state.date) && (!m.end || m.end >= state.date));
  let takenCount = 0;
  let takeAll = null;
  if (active.length) {
    const taken = m => medlogs.some(l => l.id === `${state.date}|${m.id}`);
    const setTaken = (m, on) => {
      const id = `${state.date}|${m.id}`;
      return on ? DB.put('medlogs', { id, date: state.date, medId: m.id }) : DB.del('medlogs', id);
    };
    takenCount = active.filter(taken).length;
    if (active.length > 1 && takenCount < active.length) takeAll = h('button', { class: 'primary wide', onclick: async () => {
      for (const m of active) await setTaken(m, true);
      await saveDay(() => {});
      render();
    } }, 'İlaçların hepsini aldım');
    details.meds = card('İlaç ve takviye',
      active.map(m => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: taken(m), onchange: async e => {
          await setTaken(m, e.target.checked);
          await saveDay(() => {});
          render();
        } }),
        h('span', {}, [m.name, m.dose, m.when].filter(Boolean).join(' · ')))));
  }

  details.meal = mealCard(meals, foods, settings);

  details.other = h('div', {},
    h('div', { class: 'hero purple' }, h('div', { class: 'title' }, 'Uyku, stres'), h('div', {}, 'Gece nasıldı?')),
    h('div', { class: 'card' }, sleepWheel(day.sleep)),
    h('div', { class: 'card' }, h('h2', {}, 'Stres'),
      h('div', { class: 'moods' }, STRESS.map(([label, num, face]) => {
        const on = day.stress !== null && stressName(day.stress) === label;
        return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on),
          onclick: async () => { await saveDay(d => { d.stress = on ? null : num; }); render(); } },
          h('span', { class: 'face', 'aria-hidden': 'true' }, face), label);
      }))),
    h('div', { class: 'card' }, h('h2', {}, 'Bugün başka?'),
      h('div', { class: 'row' }, Object.entries(FLAGS).map(([k, label]) => h('button', {
        class: 'pill' + (day.flags[k] ? ' on' : ''), 'aria-pressed': String(!!day.flags[k]),
        onclick: async () => { await saveDay(d => { d.flags[k] = !d.flags[k]; }); render(); },
      }, label)))),
    h('button', { class: 'primary wide', onclick: () => openCard(null) }, 'Tamam'));

  /* Bir kart açıksa yalnız o görünür. */
  if (state.open && details[state.open]) {
    out.push(h('button', { class: 'back', onclick: () => openCard(null) }, '‹ Özet'), details[state.open]);
    return out;
  }

  const eaten = Object.entries(MEALS).filter(([k]) => meals.some(m => m.id === `${state.date}|${k}`)).map(([, label]) => label);
  const flagCount = Object.keys(FLAGS).filter(k => day.flags[k]).length;
  const other = [
    day.sleep === null ? null : `Uyku ${String(day.sleep).replace('.', ',')}`,
    day.stress === null ? null : `Stres ${stressName(day.stress).toLocaleLowerCase('tr')}`,
    flagCount ? `${flagCount} etken` : null,
  ].filter(Boolean).join(' · ');
  const done = [day.itch !== null, day.rash !== null, eaten.length > 0, !!other, shots.length > 0];
  if (active.length) done.push(takenCount === active.length);
  const count = done.filter(Boolean).length;

  out.push(h('div', { class: 'progress' },
    h('div', { class: 'row between' }, h('strong', {}, 'Günün kaydı'), h('strong', {}, `${count} / ${done.length}`)),
    h('div', { class: 'bars' }, done.map((_, i) => h('span', { class: i < count ? 'full' : '' })))));

  const tile = (cls, icon, title, value, onclick, disabled) => h('button', { class: 'tile ' + cls, disabled, onclick },
    h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('strong', {}, title), h('span', { class: 'value' }, value));
  const goTab = tab => { state.tab = tab; render(); window.scrollTo(0, 0); };
  out.push(h('div', { class: 'tiles' },
    tile('coral', '✋', 'Kaşıntı', day.itch === null ? 'Seç' : `${day.itch} / 10`, () => openCard('itch')),
    tile('pink', '🔴', 'Döküntü', day.rash === null ? 'Seç' : ['0 · yok', '1 · az', '2 · orta', '3 · yaygın'][day.rash], () => openCard('rash')),
    tile('amber', '🍽️', 'Yemek', eaten.length ? eaten.join(', ') : 'Ekle', () => openCard('meal')),
    tile('purple', '🌙', 'Uyku, stres', other || 'Girilmedi', () => openCard('other')),
    tile('blue', '💊', 'İlaç', active.length ? `${takenCount} / ${active.length} alındı` : 'Liste boş',
      () => active.length ? openCard('meds') : goTab('meds')),
    tile('teal', '📷', 'Fotoğraf', shots.length ? 'Çekildi ✓' : state.date === today ? 'Çek' : 'Yok',
      () => goTab('photos'), state.date !== today)));
  if (takeAll) out.push(takeAll);
  return out;
}

function openCard(name) { state.open = name; state.search = ''; state.all = false; render(); window.scrollTo(0, 0); }

/* Dönen tekerlek. Yalnız kullanıcı dokunduysa kaydeder; ilk konumlandırma kayıt sayılmaz. */
function sleepWheel(value) {
  const ROW = 44;
  const hours = Array.from({ length: 29 }, (_, i) => i / 2);
  const text = v => String(v).replace('.', ',') + ' saat';
  const label = h('div', { class: 'muted' }, value === null ? 'Uyku: girilmedi (kaydır ya da dokun)' : 'Uyku: ' + text(value));
  let touched = false;
  let timer = null;
  let saved = value;
  const save = async v => {
    if (v === saved) return;
    saved = v;
    await saveDay(d => { d.sleep = v; });
    label.textContent = v === null ? 'Uyku: girilmedi' : 'Uyku: ' + text(v);
  };
  const wheel = h('div', { class: 'wheel', 'aria-label': 'Uyku süresi' },
    hours.map((v, i) => h('button', { onclick: () => { wheel.scrollTop = i * ROW; save(v); } }, text(v))));
  for (const type of ['pointerdown', 'touchstart', 'wheel']) wheel.addEventListener(type, () => { touched = true; }, { passive: true });
  wheel.addEventListener('scroll', () => {
    if (!touched) return;
    clearTimeout(timer);
    timer = setTimeout(() => save(hours[Math.max(0, Math.min(hours.length - 1, Math.round(wheel.scrollTop / ROW)))]), 250);
  });
  setTimeout(() => { wheel.scrollTop = (value === null ? 14 : value * 2) * ROW; }, 0);
  return h('div', {}, label, h('div', { class: 'wheelbox' }, wheel),
    h('button', { class: 'small', onclick: async () => { touched = false; await save(null); } }, 'Uykuyu sil'));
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
      /* Ölçülü besine tekrar dokunmak miktarı katlamaz: miktar düğmelerinden seçilir. */
      if (MEASURES[inc.name] && MEASURES[inc.name].unit === inc.unit && items.some(i => i.name === inc.name)) continue;
      const same = items.find(i => i.name === inc.name && i.unit === inc.unit);
      if (same) same.qty += inc.qty; else items.push({ ...inc });
    }
    return items;
  };

  const yesterday = meals.find(m => m.id === `${addDays(state.date, -1)}|${state.meal}`);
  /* Düğmeler gizlenmez, pasifleşir: seçim yaparken alttaki liste yerinden oynamaz. */
  const quick = h('div', { class: 'row quick' },
    usual ? h('button', { class: 'primary grow', disabled: meal.items.length > 0, onclick: () => write(usual) }, 'Her zamanki') : null,
    yesterday ? h('button', { class: 'grow', disabled: meal.items.length > 0, onclick: () => write(yesterday.items) }, 'Dünkü gibi') : null);
  const saveUsual = meal.items.length ? h('button', { onclick: async () => {
    const s = (await DB.get('settings', 'main')) || { id: 'main' };
    s.usual = { ...s.usual, [state.meal]: meal.items };
    await DB.put('settings', s);
    flash('"Her zamanki" kaydedildi');
    render();
  } }, 'Bunu "her zamanki" yap') : null;

  const list = meal.items.map((it, idx) => {
    const set = qty => write(meal.items.map((x, i) => i === idx ? { ...x, qty } : x).filter(x => x.qty > 0));
    const measure = MEASURES[it.name];
    /* Eski "porsiyon" kayıtları − / + ile düzenlenmeye devam eder. */
    if (measure && measure.unit === it.unit) {
      return h('div', { class: 'item' },
        h('div', { class: 'row between' }, h('strong', {}, it.name),
          h('button', { class: 'small', 'aria-label': it.name + ' çıkar', onclick: () => set(0) }, '×')),
        h('div', { class: 'measures' }, measure.options.map(n => h('button', {
          class: it.qty === n ? 'on' : '', 'aria-pressed': String(it.qty === n), onclick: () => set(n),
        }, `${amount(n)} ${it.unit}`))),
        h('div', { class: 'muted' }, measure.hint));
    }
    const step = it.unit === 'gram' ? 10 : 1;
    return h('div', { class: 'item row between' },
      h('div', { class: 'grow' }, h('div', {}, it.name), h('div', { class: 'muted' }, `${amount(it.qty)} ${it.unit}` + kcalText(it))),
      h('button', { class: 'small', 'aria-label': it.name + ' azalt', onclick: () => set(it.qty - step) }, '−'),
      h('button', { class: 'small', 'aria-label': it.name + ' artır', onclick: () => set(it.qty + step) }, '+'));
  });

  /* Sıra: bu öğünde en sık yenen üstte. Açık olan kayıt sayılmaz, yoksa dokundukça düğmeler yer değiştirir. */
  const used = {};
  for (const m of meals) if (m.type === state.meal && m.id !== mealId) for (const i of m.items) used[i.name] = (used[i.name] || 0) + 1;
  /* Menüde olmayan (kullanıcının eklediği) besin en öne gelir. */
  const rank = f => MENU[state.meal].indexOf(f.name);
  const sorted = [...foods].sort((a, b) => (used[b.name] || 0) - (used[a.name] || 0) || rank(a) - rank(b) || a.name.localeCompare(b.name, 'tr'));
  const inMeal = f => !f.meals || f.meals.includes(state.meal);
  const lower = t => t.trim().toLocaleLowerCase('tr');

  const pick = async f => {
    if (!inMeal(f)) await DB.put('foods', { ...f, meals: [...f.meals, state.meal] });
    state.search = '';
    const measure = MEASURES[f.name];
    await write(add(meal.items, [{ name: f.name, unit: measure ? measure.unit : f.unit, qty: measure ? measure.options[1] : f.qty, tags: f.tags }]));
  };
  const chips = h('div', { class: 'foods' });
  const more = h('button', { class: 'wide', onclick: () => { state.all = !state.all; showChips(); } });
  /* Arama tüm besinlerde yapılır. Yalnız düğmeler yenilenir: klavye kapanmaz. */
  const showChips = () => {
    const q = lower(state.search);
    const mine = sorted.filter(inMeal);
    const chosen = f => meal.items.some(i => i.name === f.name);
    const shown = q ? sorted.filter(f => lower(f.name).includes(q)) : state.all ? mine : mine.filter((f, i) => i < MENU_TOP || chosen(f));
    chips.replaceChildren(...shown.map(f => {
      const got = meal.items.find(i => i.name === f.name && (MEASURES[f.name] || i.unit === f.unit));
      return h('button', { class: got ? 'on' : '', 'aria-pressed': String(!!got), onclick: () => pick(f) },
        h('span', { class: 'icon', 'aria-hidden': 'true' }, ICONS[f.name] || '🍴'), h('span', {}, got ? `✓ ${f.name} (${amount(got.qty)})` : f.name));
    }));
    more.hidden = !!q || mine.length <= MENU_TOP;
    more.textContent = state.all ? 'Daha az göster' : `Tümünü göster (${mine.length})`;
    if (q && !shown.length) chips.append(h('button', { onclick: () => {
      name.value = state.search.trim();
      newFood.open = true;
      name.focus();
    } }, `"${state.search.trim()}" yeni besin olarak ekle`));
  };
  const search = h('input', { type: 'search', 'aria-label': 'Besin ara', placeholder: 'Ara: 2-3 harf yaz', value: state.search,
    oninput: e => { state.search = e.target.value; showChips(); } });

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
      const mealsFor = existing && !existing.meals ? undefined : [...new Set([...((existing && existing.meals) || []), state.meal])];
      await DB.put('foods', { id: existing ? existing.id : uid(), ...food, meals: mealsFor });
      state.search = '';
      await write(add(meal.items, [food]));
    } }, 'Ekle'));
  showChips();

  const title = { kahvalti: 'Kahvaltı', ogle: 'Öğle yemeği', aksam: 'Akşam yemeği', ara: 'Atıştırma' }[state.meal];
  return h('div', {},
    h('div', { class: 'hero amber' }, h('div', { class: 'title' }, title),
      h('div', {}, meal.items.length ? `${meal.items.length} besin seçildi` : 'Yediklerine dokun')),
    h('div', { class: 'card' },
      h('div', { class: 'scale four' }, Object.entries(MEALS).map(([k, label]) =>
        h('button', { class: state.meal === k ? 'on' : '', onclick: () => { state.meal = k; state.search = ''; state.all = false; render(); } }, label))),
      h('p', {}), plateBox(mealId, items => write(add(meal.items, items))), quick, search, chips, more, h('div', { class: 'muted' }, 'Miktarı aşağıdan seç.'), list, saveUsual, newFood),
    h('button', { class: 'primary wide', onclick: () => openCard(null) }, 'Tamam'));
}

/* ---------- Fotoğraf ---------- */
function shrink(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = h('canvas', { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Fotoğraf okunamadı')); };
    img.src = url;
  });
}

/* JPEG içindeki çekim zamanı (EXIF DateTimeOriginal). Bulunamazsa null.
   Küçültme bu bilgiyi sildiği için küçültmeden önce okunur; konum gibi diğer alanlar okunmaz. */
async function takenTime(file) {
  try {
    const v = new DataView(await file.slice(0, 262144).arrayBuffer());
    if (v.getUint16(0) !== 0xffd8) return null;
    let p = 2;
    while (v.getUint16(p) !== 0xffe1 || v.getUint32(p + 4) !== 0x45786966) {
      if (v.getUint16(p) === 0xffda) return null;
      p += 2 + v.getUint16(p + 2);
    }
    const tiff = p + 10;
    const le = v.getUint16(tiff) === 0x4949;
    const u16 = o => v.getUint16(tiff + o, le);
    const u32 = o => v.getUint32(tiff + o, le);
    const find = (ifd, tag) => {
      for (let i = 0; i < u16(ifd); i++) if (u16(ifd + 2 + i * 12) === tag) return ifd + 2 + i * 12;
      return null;
    };
    const sub = find(u32(4), 0x8769);
    const entry = sub === null ? null : find(u32(sub + 8), 0x9003);
    if (entry === null) return null;
    let text = '';
    for (let i = 0; i < 19; i++) text += String.fromCharCode(v.getUint8(tiff + u32(entry + 8) + i));
    const m = text.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/);
    if (!m) return null;
    const d = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
    return d.getFullYear() > 2000 && d <= new Date() ? d : null;
  } catch { return null; } // bozuk ya da kesik bilgi
}
const clock = d => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
/* Çekim saatine göre günün bölümü. */
const dayPart = d => { const h = d.getHours(); return h >= 5 && h < 12 ? 'Sabah' : h >= 12 && h < 17 ? 'Öğle' : h >= 17 && h < 23 ? 'Akşam' : 'Gece'; };
const shotTime = p => dayPart(new Date(p.takenAt)) + ' ' + clock(new Date(p.takenAt));

async function renderPhotos() {
  const all = (await DB.all('photos')).filter(p => p.region === state.region).sort((a, b) => a.takenAt.localeCompare(b.takenAt));
  const region = h('select', { onchange: e => { state.region = e.target.value; render(); } },
    REGION_GROUPS.map(([label, list]) => h('optgroup', { label }, list.map(r => h('option', { value: r, selected: r === state.region }, r)))));
  /* Çekim zamanı fotoğraftan okunamazsa kullanıcıya sorulur. */
  const ask = h('div', {});
  const save = async (data, taken) => {
    await DB.put('photos', { id: uid(), date: isoDate(taken), takenAt: taken.toISOString(), region: state.region, data });
    flash('Kaydedildi: ' + niceDate(isoDate(taken)) + ' ' + clock(taken));
    render();
  };
  const localValue = d => `${isoDate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const file = h('input', { type: 'file', accept: 'image/*', onchange: async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    ask.replaceChildren();
    try {
      const taken = await takenTime(f);
      const data = await shrink(f);
      if (taken) { await save(data, taken); return; }
      const when = h('input', { type: 'datetime-local', value: localValue(new Date()), max: localValue(new Date()) });
      ask.replaceChildren(
        h('label', { class: 'field' }, 'Çekim zamanı okunamadı. Ne zaman çektin?', when),
        h('button', { class: 'primary', onclick: async () => {
          const d = new Date(when.value);
          if (!when.value || d > new Date()) { flash('Geçerli bir tarih ve saat seç'); return; }
          await save(data, d);
        } }, 'Fotoğrafı kaydet'));
    } catch (err) { flash(err.message); }
  } });
  const last = all[all.length - 1];
  const out = [card('Yeni fotoğraf',
    h('label', { class: 'field' }, 'Bölge', region),
    h('p', { class: 'muted' }, 'Aynı saat, aynı ışık, aynı mesafe. Yüzün görünmesin.' + (last ? ' Aşağıdaki son fotoğrafın açısından çek.' : '')),
    h('label', { class: 'filebtn' }, 'Fotoğraf çek veya seç', file), ask)];

  if (all.length) {
    const pick = (p, onPick) => h('select', { onchange: e => onPick(all[Number(e.target.value)]) },
      all.map((x, i) => h('option', { value: i, selected: x === p },
        niceDate(x.date) + ' · ' + shotTime(x))));
    const side = initial => {
      const part = h('strong', {}, shotTime(initial));
      const img = h('img', { class: 'photo', src: initial.data, alt: state.region + ' fotoğrafı' });
      let current = initial;
      const remove = h('button', { onclick: async () => {
        if (!confirm(niceDate(current.date) + ' fotoğrafı silinsin mi? Geri alınamaz.')) return;
        await DB.del('photos', current.id);
        render();
      } }, 'Sil');
      return h('div', {}, pick(initial, p => { current = p; img.src = p.data; part.textContent = shotTime(p); }), part, img, remove);
    };
    out.push(card(all.length > 1 ? 'Karşılaştır (ilk ve son)' : 'Son fotoğraf',
      h('div', { class: all.length > 1 ? 'compare' : '' }, all.length > 1 ? side(all[0]) : null, side(last))));
  }
  return out;
}

/* ---------- İlaçlar ---------- */
/* İlaç adı listesi uygulamanın içindedir; yazılan hiçbir şey dışarı gönderilmez. */
const plain = t => t.toLocaleLowerCase('tr').replace(/[çğışöü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ş: 's', ö: 'o', ü: 'u' })[c]);
let drugList = null;
async function loadDrugs() {
  if (!drugList) {
    const res = await fetch('ilaclar.json');
    if (!res.ok) throw new Error('İlaç listesi yüklenemedi');
    drugList = (await res.json()).ilaclar.map(([name, code]) => ({ name, code, key: plain(name) }));
  }
  return drugList;
}
/* En az 3 harf. Yazılan her kelime geçmeli; adı böyle başlayanlar önce gelir. */
function findDrugs(list, query) {
  const q = plain(query.trim());
  if (q.length < 3) return [];
  const words = q.split(/\s+/);
  const hits = list.filter(d => words.every(w => d.key.includes(w)));
  return hits.sort((a, b) => Number(b.key.startsWith(words[0])) - Number(a.key.startsWith(words[0])));
}

async function renderMeds() {
  const meds = await DB.all('meds');
  const input = props => h('input', { type: 'text', maxLength: 80, ...props });
  const matches = h('div', { class: 'matches' });
  let typed = '';
  const name = input({ placeholder: '3 harf yaz', autocomplete: 'off', oninput: async () => {
    typed = name.value;
    let list;
    try { list = await loadDrugs(); }
    catch { matches.replaceChildren(h('p', { class: 'muted' }, 'Liste açılamadı. Adı elle yazabilirsin.')); return; }
    if (typed !== name.value) return;
    const hits = findDrugs(list, typed);
    matches.replaceChildren(...hits.slice(0, 20).map(d => h('button', { onclick: () => { name.value = d.name; matches.replaceChildren(); } }, d.name)));
    if (hits.length > 20) matches.append(h('p', { class: 'muted' }, `${hits.length} sonuç var; yazmaya devam et.`));
    if (!hits.length && typed.trim().length >= 3) matches.append(h('p', { class: 'muted' }, 'Listede yok. Yazdığın gibi ekleyebilirsin.'));
  } });
  const note = text => matches.replaceChildren(h('p', { class: 'muted' }, text));
  const scanButton = h('button', { class: 'wide', onclick: () => openScanner(async code => {
    let list;
    try { list = await loadDrugs(); }
    catch { note('Liste açılamadı. Adı elle yazabilirsin.'); return; }
    const hit = list.find(d => d.code === code);
    if (!hit) { note(`Okunan kod (${code}) listede yok. Adı elle yazabilirsin.`); return; }
    name.value = hit.name;
    note('Kutudan okundu. Adı kontrol et, sonra "Listeye ekle".');
  }) }, '📷 Kutuyu okut');
  const dose = input({ placeholder: 'doktorun yazdığı gibi' });
  const when = input({ placeholder: 'örnek: sabah, tok' });
  const start = input({ type: 'date', value: isoDate(new Date()) });
  const end = input({ type: 'date' });
  const out = [card('Ekle',
    h('label', { class: 'field' }, 'İlaç / takviye adı', name), matches, scanButton,
    h('label', { class: 'field' }, 'Doz', dose),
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

async function doExport(password) {
  if (password.length < 8) { flash('Parola en az 8 karakter olmalı'); return; }
  const backup = await sealBackup(await DB.exportAll(), password);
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

/* Yedek al, yükle, sil. Rıza ekranında da kullanılır. */
function backupCards(lastBackup) {
  const pass = () => h('input', { type: 'password', autocomplete: 'off', maxLength: 100 });
  const exportPass = pass();
  const importPass = pass();
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async e => {
    const f = e.target.files[0];
    if (!f) return;
    if (!confirm('Bu telefondaki kayıtların tamamı yedekteki ile değişecek. Devam edilsin mi?')) { e.target.value = ''; return; }
    try {
      const data = await openBackup(JSON.parse(await f.text()), importPass.value);
      /* Bu telefonda verilen rıza, yedektekiyle değişmez. */
      const consent = await DB.get('settings', 'consent');
      await DB.importAll(data);
      if (consent) await DB.put('settings', consent);
      else await DB.del('settings', 'consent');
      await seedFoods();
      flash('Yedek yüklendi');
    } catch (err) { alert('Yüklenemedi: ' + err.message); }
    render();
  } });
  return [
    card('Yedek al',
      h('p', {}, 'Kayıtların yalnız bu telefonda durur. Haftada bir yedek al.'),
      h('p', { class: 'muted' }, lastBackup ? 'Son yedek: ' + niceDate(lastBackup) : ''),
      h('label', { class: 'field' }, 'Yedek parolası (en az 8 karakter)', exportPass),
      h('p', { class: 'muted' }, 'Parolayı unutursan yedek açılamaz.'),
      h('button', { class: 'primary', onclick: () => doExport(exportPass.value) }, 'Yedeği dışarı al')),
    card('Yedekten yükle', h('label', { class: 'field' }, 'Yedeğin parolası', importPass), h('label', { class: 'filebtn' }, 'Yedek dosyası seç', file)),
    card('Her şeyi sil', h('button', { onclick: async () => {
      if (!confirm('Tüm kayıtlar ve fotoğraflar silinecek. Geri alınamaz. Emin misin?')) return;
      await DB.wipe();
      state.aydinlatmaRead = null;
      await seedFoods();
      render();
    } }, 'Tüm verimi sil')),
  ];
}

async function renderBackup() {
  const s = await DB.get('settings', 'main');
  return [
    card('Gizlilik ve başvuru',
      h('details', {}, h('summary', {}, 'Aydınlatma Metni'), aydinlatmaNodes()),
      h('p', {}, 'Başvuru ve sorular: ', h('a', { href: 'mailto:' + KVKK_MAIL }, KVKK_MAIL)),
      h('button', { onclick: async () => {
        if (!confirm('Rızanı geri alırsan yeni kayıt giremezsin. Kayıtların silinmez. Devam edilsin mi?')) return;
        await DB.put('settings', { ...(await DB.get('settings', 'consent')), withdrawnAt: new Date().toISOString() });
        state.aydinlatmaRead = null;
        render();
      } }, 'Açık rızamı geri al')),
    ...backupCards(s && s.lastBackup),
    card(null, h('p', { class: 'muted' }, 'Bu uygulama doktorluk yapmaz. Nefes darlığı veya dudak, dil, boğaz şişmesinde 112\'yi ara.')),
  ];
}

/* ---------- gezinme ---------- */
const TABS = {
  today: ['Bugün', renderToday], photos: ['Fotoğraf', renderPhotos], meds: ['İlaçlar', renderMeds],
  history: ['Geçmiş', renderHistory], backup: ['Ayarlar', renderBackup],
};
let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  /* Aydınlatma ve açık rıza olmadan hiçbir ekran açılmaz. */
  const ok = consentOk(await DB.get('settings', 'consent'));
  const [title, fn] = ok ? TABS[state.tab] : ['Cilt Takip', renderGate];
  const nodes = await fn();
  if (seq !== renderSeq) return;
  document.getElementById('title').textContent = title;
  document.querySelector('nav').hidden = !ok;
  view.replaceChildren(...nodes);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
}
function go(date) { state.date = date; state.open = null; state.lastTouch = 0; render(); }

/* Hazır besinleri ekler ve eskilerine öğün bilgisi yazar. Kullanıcının kendi besinlerine dokunmaz. */
async function seedFoods() {
  const settings = (await DB.get('settings', 'main')) || { id: 'main', usual: {} };
  if (settings.seedVersion === SEED_VERSION) return;
  const foods = await DB.all('foods');
  for (const [i, [name, unit, qty, tags]] of SEED.entries()) {
    const id = 'seed' + i;
    const meals = Object.keys(MENU).filter(k => MENU[k].includes(name));
    const old = foods.find(f => f.id === id) || foods.find(f => f.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'));
    if (!old) await DB.put('foods', { id, name, unit, qty, tags, meals });
    else if (old.meals) await DB.put('foods', { ...old, meals: [...new Set([...old.meals, ...meals])] });
  }
  await DB.put('settings', { ...settings, seedVersion: SEED_VERSION });
}

async function start() {
  await seedFoods();
  document.querySelector('nav').addEventListener('click', e => {
    const tab = e.target.dataset.tab;
    if (tab) { state.tab = tab; state.open = null; render(); window.scrollTo(0, 0); }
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
    state.open = null;
    state.lastTouch = 0;
    if (state.tab === 'today') render();
  });
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  render();
}
start();
