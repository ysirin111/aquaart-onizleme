// Çerez bilgilendirme bandı (inc/cerez.php; spec §6.8, §11 #23). Bandın görünürlüğünü <head>'deki
// satır içi betik ilk boyamadan önce karara bağlar (html.sb-cerez-acik; layout.css); bu dosya
// kapatma, odak ve --sb-cerez-yuk işini yürütür. Kapatma tercihi bu tarayıcıda, localStorage'da; çerez yazılmaz. Depolama
// kapalıysa (gizli pencere, engelli site verisi) bant her sayfada açılır, kapatma o sayfa için
// geçerli olur. Kapatınca odak bantta idiyse içeriğe geçer (<main tabindex="-1">, Blocksy
// inc/components/global-attrs.php:3-8), sayfa kaymadan. Geçiş yok; azaltılacak hareket de yok.
(() => {
  const ANAHTAR = 'sb-cerez-bandi';
  const bant = document.getElementById('sb-cerez');
  const dugme = bant ? bant.querySelector('[data-sb-cerez-kapat]') : null;
  if (!dugme) {
    return;
  }

  // Kapatılmış tercihte bant hiç görünmez (sınıf eklenmedi): yükseklik payı gerekmez.
  if (!document.documentElement.classList.contains('sb-cerez-acik')) {
    return;
  }

  // Yapışkan bant açıkken odak onun altında kalmasın (WCAG 2.2 2.4.11; W3C F110): odak kaydırma payı
  // layout.css'te (html { scroll-padding-bottom }); bant yüksekliği --sb-cerez-yuk üzerinden o kurala girer.
  // Satır içi scroll-padding yazılmaz: CSS kuralını ezip WhatsApp düğmesinin payını yutuyordu.
  const kok = document.documentElement;
  // Bant yüksekliği --sb-cerez-yuk'te: sağ alttaki WhatsApp düğmesi bandın üstünde durur (layout.css).
  const boslukAyarla = () => {
    kok.style.setProperty('--sb-cerez-yuk', bant.hidden ? '0px' : `${bant.offsetHeight}px`);
  };

  boslukAyarla();
  if ('ResizeObserver' in window) {
    new ResizeObserver(boslukAyarla).observe(bant);
  }

  dugme.addEventListener('click', () => {
    const odakBantta = bant.contains(document.activeElement);
    bant.hidden = true;
    boslukAyarla();
    try {
      window.localStorage.setItem(ANAHTAR, 'kapatildi');
    } catch (e) {
      // Depolama yok: kapatma yalnız bu sayfa için.
    }
    const ana = document.getElementById('main');
    if (odakBantta && ana) {
      ana.focus({ preventScroll: true });
    }
  });
})();
