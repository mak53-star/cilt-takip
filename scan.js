/* İlaç kutusundaki karekodu ya da çizgili barkodu okur. Her şey telefonda yapılır:
   görüntü kaydedilmez ve dışarı gönderilmez. */
'use strict';

ZXingWASM.prepareZXingModule({ overrides: {
  locateFile: (path, prefix) => path.endsWith('.wasm') ? new URL('vendor/zxing_reader.wasm', location.href).href : prefix + path,
} });

/* Karekodda ürün numarası (01) alanındadır: 14 hane, baştaki 0 atılınca kutudaki barkod kalır.
   Seri no, parti ve son kullanma tarihi okunsa da kullanılmaz. */
function barcodeOf(text) {
  const t = text.replace(/^[\]\x1d]*(d2)?\x1d?/, '');
  const gs1 = t.match(/^\(?01\)?0(\d{13})/);
  if (gs1) return gs1[1];
  return /^\d{13}$/.test(t) ? t : null;
}

async function readCode(image) {
  const found = await ZXingWASM.readBarcodes(image, { formats: ['DataMatrix', 'EAN13'], textMode: 'Plain', tryHarder: true, maxNumberOfSymbols: 4 });
  for (const r of found) {
    const code = r.isValid && barcodeOf(r.text);
    if (code) return code;
  }
  return null;
}

/* Tam ekran okutma penceresi. Okunan barkodu onCode'a verir ve kapanır. */
function openScanner(onCode) {
  let stream = null, closed = false;
  const video = h('video', { playsInline: true, muted: true, autoplay: true });
  const info = h('p', {}, 'Kamera açılıyor…');
  const close = () => {
    closed = true;
    if (stream) stream.getTracks().forEach(t => t.stop());
    document.removeEventListener('visibilitychange', onHide);
    box.remove();
  };
  const onHide = () => { if (document.hidden && !picking) close(); };
  const done = code => { if (closed) return; close(); onCode(code); };
  let picking = false;
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment',
    onclick: () => { picking = true; },
    onchange: async e => {
      picking = false;
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      info.textContent = 'Fotoğraf inceleniyor…';
      try {
        const code = await readCode(f);
        if (code) done(code);
        else info.textContent = 'Fotoğrafta kod okunamadı. Koda yaklaş, ışık düz gelsin, tekrar çek.';
      } catch (err) { info.textContent = 'Okuyucu çalışmadı: ' + err.message; }
    } });
  const box = h('div', { class: 'scanner' }, video, info,
    h('label', { class: 'filebtn' }, 'Fotoğraf çekerek okut', file),
    h('button', { onclick: close }, 'Vazgeç'));
  document.body.append(box);
  document.addEventListener('visibilitychange', onHide);

  const canvas = document.createElement('canvas');
  const scan = async () => {
    if (closed) return;
    if (video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0);
      try {
        const code = await readCode(ctx.getImageData(0, 0, canvas.width, canvas.height));
        if (code) return done(code);
      } catch (err) { info.textContent = 'Okuyucu çalışmadı: ' + err.message; return; }
    }
    setTimeout(scan, 200);
  };
  (async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (closed) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      await video.play();
      info.textContent = 'Karekodu ya da çizgili barkodu ortaya getir.';
      scan();
    } catch (err) {
      video.hidden = true;
      info.textContent = `Kamera açılamadı (${err.name}). Aşağıdan fotoğraf çekerek okutabilirsin.`;
    }
  })();
  return close;
}
