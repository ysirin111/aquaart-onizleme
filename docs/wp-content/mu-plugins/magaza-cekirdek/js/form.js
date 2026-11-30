/**
 * Form modülü betiği (v0.6.0; spec §2.2–2.3). Bağımlılıksız; her form[data-sb-form] için:
 * - Sayfa açılınca önbelleksiz uçtan imzalı belirteç alır (sayfa günlerce önbellekte kalabilir) ve gönder düğmesini açar.
 * - Belirteç 3 sn'den gençse kalan süreyi bekleyip gönderir (düğme kilitli, "Gönderiliyor…").
 * - 200: formun yerine teşekkür; 422: iletiler alanların altına, odak ilk hatalı alana; 403: bir kez yeni belirteç,
 *   3 sn bekleme, yeniden gönderim; 413/429/503: sunucunun iletisi, değerler formda kalır; ağ hatası: bağlantı iletisi.
 * Belirteç form öğesinin data-sb-belirtec niteliğinde durur (gizli değildir; imza sunucudadır).
 */
(() => {
  'use strict';

  const EN_AZ_YAS = 3000;
  const PAY = 250;
  const ILETI_AG = 'Bağlantı kurulamadı; lütfen yeniden deneyin.';
  const ILETI_YENILE = 'Sayfayı yenileyip yeniden deneyin.';
  const uyku = (ms) => new Promise((coz) => { setTimeout(coz, ms); });

  function kur(form) {
    const dugme = form.querySelector('button[type="submit"]');
    const sonuc = form.querySelector('.sb-form__sonuc');
    if (!dugme || !sonuc) {
      return;
    }
    const dugmeMetni = dugme.textContent;
    let alindi = 0;
    let suruyor = false;

    const girdiler = () => [...form.elements].filter((e) => /^alanlar\[[a-z][a-z0-9_]*\]$/.test(e.name || ''));
    const alanAdi = (e) => e.name.slice(8, -1);

    async function belirtecAl() {
      const yanit = await fetch(form.dataset.sbBelirtecUc, { headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'omit' });
      const veri = await yanit.json();
      if (!yanit.ok || !veri.belirtec) {
        throw new Error('belirteç alınamadı');
      }
      form.dataset.sbBelirtec = veri.belirtec;
      alindi = Date.now();
    }

    function sonucYaz(metin) {
      sonuc.textContent = metin;
      sonuc.hidden = metin === '';
    }

    function hataTemizle(girdi) {
      const p = document.getElementById(girdi.getAttribute('aria-describedby') || '');
      if (p) {
        p.textContent = '';
        p.hidden = true;
      }
      girdi.removeAttribute('aria-invalid');
    }

    function hatalariGoster(hatalar) {
      let ilk = null;
      for (const girdi of girdiler()) {
        const ileti = hatalar[alanAdi(girdi)];
        if (!ileti) {
          continue;
        }
        const p = document.getElementById(girdi.getAttribute('aria-describedby') || '');
        if (p) {
          p.textContent = ileti;
          p.hidden = false;
        }
        girdi.setAttribute('aria-invalid', 'true');
        ilk = ilk || girdi;
      }
      if (hatalar._form) {
        sonucYaz(hatalar._form);
      }
      if (ilk) {
        ilk.focus();
      }
    }

    function basari(ileti) {
      // Öbür öğeler kaldırılır, gizlenmez: temanın [type=submit]{display:…} kuralı `hidden`ı ezebilir (Blocksy).
      [...form.children].filter((cocuk) => cocuk !== sonuc).forEach((cocuk) => cocuk.remove());
      sonucYaz(ileti);
      sonuc.setAttribute('tabindex', '-1');
      sonuc.focus();
    }

    async function gonder(yenileyebilir) {
      if (!form.dataset.sbBelirtec) {
        await belirtecAl();
      }
      const kalan = EN_AZ_YAS + PAY - (Date.now() - alindi);
      if (kalan > 0) {
        await uyku(kalan);
      }
      const alanlar = {};
      for (const girdi of girdiler()) {
        alanlar[alanAdi(girdi)] = girdi.value;
      }
      const tuzak = form.querySelector('[name="tuzak"]');
      const yanit = await fetch(form.dataset.sbUc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ alanlar, belirtec: form.dataset.sbBelirtec, tuzak: tuzak ? tuzak.value : '', sayfa: location.href }),
        cache: 'no-store',
        credentials: 'omit',
      });
      let veri = {};
      try {
        veri = await yanit.json();
      } catch (e) {
        veri = {};
      }
      if (yanit.status === 200 && veri.durum === 'tamam') {
        basari(veri.ileti || '');
      } else if (yanit.status === 200) {
        // 200 ama uçtan gelmeyen gövde (barındırıcının ya da güvenlik katmanının sayfası): başarı sayılmaz.
        sonucYaz(ILETI_AG);
      } else if (yanit.status === 422) {
        hatalariGoster(veri.hatalar || {});
        if (!veri.hatalar) {
          sonucYaz(veri.ileti || ILETI_AG);
        }
      } else if (yanit.status === 403 && yenileyebilir) {
        await belirtecAl();
        await gonder(false);
      } else if (yanit.status === 403) {
        sonucYaz(ILETI_YENILE);
      } else {
        sonucYaz(veri.ileti || ILETI_AG);
      }
    }

    form.addEventListener('input', (olay) => {
      if (olay.target instanceof HTMLElement && olay.target.hasAttribute('aria-invalid')) {
        hataTemizle(olay.target);
      }
    });

    form.addEventListener('submit', async (olay) => {
      olay.preventDefault();
      if (suruyor) {
        return;
      }
      suruyor = true;
      dugme.disabled = true;
      dugme.textContent = 'Gönderiliyor…';
      sonucYaz('');
      girdiler().forEach(hataTemizle);
      try {
        await gonder(true);
      } catch (e) {
        sonucYaz(ILETI_AG);
      } finally {
        suruyor = false;
        dugme.disabled = false;
        dugme.textContent = dugmeMetni;
      }
    });

    // Belirteç alınamazsa da düğme açılır: gönderimde yeniden denenir.
    belirtecAl().catch(() => {}).finally(() => { dugme.disabled = false; });
  }

  const baslat = () => document.querySelectorAll('form[data-sb-form]').forEach(kur);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', baslat);
  } else {
    baslat();
  }
})();
