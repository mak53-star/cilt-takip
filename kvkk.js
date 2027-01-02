/* KVKK: aydınlatma, açık rıza, rıza kaydı ve şifreli yedek. Metin değişirse KVKK_VERSION artırılır. */
'use strict';

const KVKK_VERSION = '0.1';
const KVKK_MAIL = 'info@skeylap.com';

/* [başlık, paragraflar] */
const AYDINLATMA = [
  ['Sürüm', ['Son güncelleme: 27.12.2026, sürüm ' + KVKK_VERSION]],
  ['Veri sorumlusu', ['Mehmet Hilmi Ak, Kerem Sk., Üsküdar, İstanbul, ' + KVKK_MAIL]],
  ['Hangi veriler, neden, hangi hukuki sebeple', [
    'Kaşıntı, döküntü, uyku, stres ve işaretlediğiniz etkenler: belirtilerinizi izlemeniz için (açık rıza, m.6).',
    'Yedikleriniz ve miktarları: beslenme günlüğü için (açık rıza, m.6).',
    'İlaç ve takviye kayıtları: ilaç günlüğü için (açık rıza, m.6).',
    'Cilt fotoğrafları ve bölge bilgisi: görünümü karşılaştırmanız için (açık rıza, m.6).',
    'Kayıt süresi, güncellenme zamanı ve uygulama ayarları: uygulamanın çalışması için (sözleşmenin ifası, m.5; sağlık kaydına bağlı olanlar için açık rıza).',
    'IP adresi, tarayıcı ve cihaz bilgisi: sayfanın size ulaştırılması ve güvenlik için (meşru menfaat, m.5).',
  ]],
  ['Saklama süresi', ['Kayıtlarınız siz silene kadar saklanır. Sunucu kayıtlarının süresini barındırma sağlayıcısı belirler.']],
  ['Verileriniz nerede durur', ['Sağlık kayıtlarınız ve cilt fotoğraflarınız yalnız telefonunuzda saklanır; bize gönderilmez. Tabak analizi kullanırsanız yalnız o yemek fotoğrafı, ayrı metin ve rıza ile gönderilir. Tarayıcı verisi silinirse kayıtlar gider.']],
  ['Toplama yöntemi', ['Uygulamaya sizin girdiğiniz bilgiler, seçtiğiniz ya da çektiğiniz fotoğraflar ve sayfa açılırken otomatik oluşan sunucu kayıtları.']],
  ['Aktarım', [
    'Uygulama sayfası GitHub, Inc. (GitHub Pages, ABD) üzerinde barındırılır; yalnız IP ve cihaz bilgisi bu şirkete ulaşır.',
    'Yedek dosyası parolanızla şifrelenir. Nereye kaydedeceğiniz ya da kime göndereceğiniz sizin seçiminizdir.',
  ]],
  ['Haklarınız (KVKK m.11)', ['Verinizin işlenip işlenmediğini ve amacını öğrenmek, bilgi istemek, aktarıldığı üçüncü kişileri bilmek, düzeltme, silme ya da yok etme istemek, bu işlemlerin üçüncü kişilere bildirilmesini istemek, yalnızca otomatik analizle aleyhinize çıkan sonuca itiraz etmek ve zararınızın giderilmesini istemek.']],
  ['Başvuru', [KVKK_MAIL + ' adresine yazın. En geç 30 gün içinde yanıtlanır.']],
];
const RIZA = 'Belirti, beslenme, ilaç, uyku ve stres bilgilerimin ve cilt fotoğraflarımın, günlük takip yapabilmem amacıyla bu telefonda işlenmesine açık rıza veriyorum. Rızamı Ayarlar ekranından geri alabilirim.';

const consentOk = record => !!record && record.version === KVKK_VERSION && !!record.consentAt && !record.withdrawnAt;

function aydinlatmaNodes() {
  return AYDINLATMA.flatMap(([title, lines]) => [h('h2', {}, title), ...lines.map(t => h('p', {}, t))]);
}

/* Açılış: önce aydınlatma, sonra ayrı ekranda açık rıza. */
async function renderGate() {
  if (!state.aydinlatmaRead) {
    return [card('Aydınlatma Metni', aydinlatmaNodes(),
      h('button', { class: 'primary wide', onclick: () => { state.aydinlatmaRead = new Date().toISOString(); render(); window.scrollTo(0, 0); } }, 'Okudum ve anladım'))];
  }
  const adult = h('input', { type: 'checkbox' });
  const agree = h('input', { type: 'checkbox' });
  const out = [card('Açık rıza',
    h('label', { class: 'check' }, agree, h('span', {}, RIZA)),
    h('label', { class: 'check' }, adult, h('span', {}, '18 yaşından büyüğüm.')),
    h('button', { class: 'primary wide', onclick: async () => {
      if (!agree.checked || !adult.checked) { flash('İki kutu da gerekli'); return; }
      const old = await DB.get('settings', 'consent');
      const entry = { version: KVKK_VERSION, readAt: state.aydinlatmaRead, consentAt: new Date().toISOString(), withdrawnAt: null };
      await DB.put('settings', { id: 'consent', ...entry, history: [...((old && old.history) || []), ...(old ? [{ version: old.version, consentAt: old.consentAt, withdrawnAt: old.withdrawnAt }] : [])] });
      render();
    } }, 'Devam et'),
    h('p', { class: 'muted' }, 'Rıza vermeden sağlık kaydı tutulamaz. Uygulamayı 18 yaşından küçükler kullanamaz.'))];
  /* Rıza geri alındıktan sonra da veri indirilebilir ve silinebilir. */
  if ((await DB.all('days')).length || (await DB.all('photos')).length) out.push(...backupCards());
  return out;
}

/* ---------- şifreli yedek ---------- */
const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

async function backupKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealBackup(backup, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await backupKey(password, salt), new TextEncoder().encode(JSON.stringify(backup)));
  return { app: 'cilt-takip', encrypted: 1, salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)) };
}
/* Eski şifresiz yedekler olduğu gibi döner. */
async function openBackup(file, password) {
  if (!file || !file.encrypted) return file;
  try {
    const key = await backupKey(password, fromB64(file.salt));
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) }, key, fromB64(file.data));
    return JSON.parse(new TextDecoder().decode(data));
  } catch { throw new Error('Parola yanlış ya da dosya bozuk.'); }
}
