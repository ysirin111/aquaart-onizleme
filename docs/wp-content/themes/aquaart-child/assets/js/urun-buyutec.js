/**
 * Ürün görseli büyüteci (owner 2026-11-18): fare ana görselin üstündeyken yuvarlak bir mercek imlecin
 * altındaki bölgeyi ZOOM kat büyütülmüş gösterir.
 *
 * - Kaynak, seçili küçük görselin tam boyudur (data-tam, sb-urun-tam; ölçüsü data-tam-g × data-tam-y).
 *   Küçük yoksa ana görselin kendisi kullanılır.
 * - Yalnız fare/izleme dörtgeni olan cihazda ((hover: hover) and (pointer: fine)): dokunmatikte tam ekran
 *   ve kaydırma zaten var.
 * - Mercek süstür: aria-hidden, pointer-events: none — tık altındaki tam ekran düğmesine gider. Ok
 *   düğmelerinin üstünde, sahnede video varken (tam ekran düğmesi gizli), sahneden çıkınca ve sayfa
 *   kayınca kapanır; fare kıpırdamadan seçili görsel değişirse yeni görsele geçer.
 * - Eşleme: ana görsel sahneyi object-fit: cover ile doldurur ve sb-urun-buyuk tam boyun ortadan
 *   kırpılmış hâlidir; bu yüzden tam boy da sahneye "cover" oturtulmuş sayılır.
 * - DOM sırası: mercek tam ekran düğmesinin hemen önüne girer; urun-galeri.js yeni ana görseli eskisinin
 *   hemen arkasına eklediği için görsel geçişinde de mercek görselin üstünde, okların altında kalır.
 */
( function () {
	'use strict';

	var galeriKoku = document.querySelector( '[data-sb-galeri]' );
	var sahne = galeriKoku && galeriKoku.querySelector( '.sb-urun__sahne' );
	var buyut = sahne && sahne.querySelector( '[data-sb-galeri-buyut]' );
	if ( ! sahne || ! buyut || ! window.matchMedia || ! window.matchMedia( '(hover: hover) and (pointer: fine)' ).matches ) {
		return;
	}

	var ZOOM = 2.5;
	var mercek = document.createElement( 'div' );
	mercek.className = 'sb-urun__mercek';
	mercek.setAttribute( 'aria-hidden', 'true' );
	mercek.hidden = true;
	sahne.insertBefore( mercek, buyut );

	var kaynak = '';

	// Seçili görselin tam boyu ve ölçüsü; küçük yoksa (tek görsel) güncel ana görsel.
	function secili() {
		var kucuk = document.querySelector( '[data-sb-galeri-kucukler] [data-sb-galeri-kucuk][aria-current="true"]' );
		var adres = kucuk ? kucuk.getAttribute( 'data-tam' ) || '' : '';
		if ( adres ) {
			return {
				adres: adres,
				g: parseInt( kucuk.getAttribute( 'data-tam-g' ), 10 ) || 0,
				y: parseInt( kucuk.getAttribute( 'data-tam-y' ), 10 ) || 0,
			};
		}
		var analar = sahne.querySelectorAll( '[data-sb-galeri-ana]' );
		var ana = analar[ analar.length - 1 ];
		return ana ? { adres: ana.currentSrc || ana.src || '', g: ana.naturalWidth, y: ana.naturalHeight } : { adres: '', g: 0, y: 0 };
	}

	function kapat() {
		if ( ! mercek.hidden ) {
			mercek.hidden = true;
		}
	}

	function goster( olay ) {
		var s = secili();
		if ( ! s.adres || ! s.g || ! s.y ) {
			kapat();
			return;
		}
		if ( s.adres !== kaynak ) {
			kaynak = s.adres;
			// url("…") içinde yalnız tırnak, ters bölü ve satır sonu sorun çıkarır.
			mercek.style.backgroundImage = 'url("' + kaynak.replace( /["\\\n\r]/g, function ( k ) {
				return encodeURIComponent( k );
			} ) + '")';
		}
		mercek.hidden = false;

		var r = sahne.getBoundingClientRect();
		var x = olay.clientX - r.left;
		var y = olay.clientY - r.top;
		var olcek = Math.max( r.width / s.g, r.height / s.y );
		var gw = s.g * olcek;
		var gy = s.y * olcek;
		var yari = mercek.offsetWidth / 2;
		mercek.style.transform = 'translate(' + ( x - yari ) + 'px, ' + ( y - yari ) + 'px)';
		mercek.style.backgroundSize = gw * ZOOM + 'px ' + gy * ZOOM + 'px';
		mercek.style.backgroundPosition =
			( yari - ( x - ( r.width - gw ) / 2 ) * ZOOM ) + 'px ' + ( yari - ( y - ( r.height - gy ) / 2 ) * ZOOM ) + 'px';
	}

	var son = null; // Son imleç konumu (görüntü alanında): fare kıpırdamadan galeri değişince mercek buradan yenilenir.

	sahne.addEventListener( 'pointermove', function ( olay ) {
		if ( 'mouse' !== olay.pointerType || buyut.hidden || ( olay.target.closest && olay.target.closest( '.sb-urun__ok' ) ) ) {
			kapat();
			return;
		}
		son = { clientX: olay.clientX, clientY: olay.clientY };
		goster( son );
	} );
	sahne.addEventListener( 'pointerleave', kapat );
	// Sayfa kayınca imlecin altındaki bölge değişir; mercek sonraki fare hareketinde yeniden açılır.
	window.addEventListener( 'scroll', kapat, { passive: true } );

	// Görsel klavyeyle, varyasyon seçimiyle ya da videoya geçerek değişirse (fare kıpırdamadan) açık mercek
	// eski fotoğrafta kalmasın: yeni seçili görsele geçer, sahnede video varsa kapanır. Merceğin kendi
	// değişiklikleri dinlenmez.
	new MutationObserver( function ( kayitlar ) {
		if ( mercek.hidden || ! son || kayitlar.every( function ( k ) {
			return k.target === mercek;
		} ) ) {
			return;
		}
		if ( buyut.hidden ) {
			kapat();
		} else {
			goster( son );
		}
	} ).observe( galeriKoku, { subtree: true, childList: true, attributes: true, attributeFilter: [ 'aria-current', 'hidden', 'src' ] } );
}() );
