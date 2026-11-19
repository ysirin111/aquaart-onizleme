/**
 * Mozaik gece görünümü — [data-sb-gece] hücresindeki güneş/ay düğmesi gece görselini açıp kapatır.
 *
 * - Düğme JS yoksa gizli (hidden), burada açılır: JS'siz sayfada çalışmayan düğme yok.
 * - Gece görseli display:none + loading="lazy": ilk geçişte akışa girip iner (sayfa açılışında inmez;
 *   ana sayfa mobil bütçesi). Çözülünce saydamlıkla belirir; çözülmeden açılırsa yarım görünürdü.
 * - Durum yalnız aria-pressed + sınıf; bağlantı (kutu) ve tıkı ayrı, düğme kategoriye götürmez.
 */
( function () {
	'use strict';

	Array.prototype.forEach.call( document.querySelectorAll( '[data-sb-gece] [data-sb-gece-dugme]' ), function ( dugme ) {
		var hucre = dugme.closest( '[data-sb-gece]' );
		var gorsel = hucre && hucre.querySelector( '.sb-mozaik__gece' );
		if ( ! gorsel ) {
			return;
		}
		dugme.hidden = false;

		dugme.addEventListener( 'click', function () {
			var gece = dugme.getAttribute( 'aria-pressed' ) !== 'true';
			dugme.setAttribute( 'aria-pressed', gece ? 'true' : 'false' );
			if ( ! gece ) {
				hucre.classList.remove( 'is-gece' );
				return;
			}
			gorsel.loading = 'eager'; // Tıkta beklemeden insin (lazy yalnız açılışı korur).
			hucre.classList.add( 'is-gece-hazir' );
			var goster = function () {
				if ( dugme.getAttribute( 'aria-pressed' ) === 'true' ) {
					hucre.classList.add( 'is-gece' );
				}
			};
			// decode() yükleme başlamadan reddedebiliyor: önce load/error beklenir, decode yalnız süsler.
			new Promise( function ( coz, reddet ) {
				if ( gorsel.complete ) {
					( gorsel.naturalWidth ? coz : reddet )();
					return;
				}
				gorsel.addEventListener( 'load', coz, { once: true } );
				gorsel.addEventListener( 'error', reddet, { once: true } );
			} ).then( function () {
				return gorsel.decode ? gorsel.decode().catch( function () {} ) : null;
			} ).then( function () {
				window.requestAnimationFrame( goster );
			}, function () {
				// Gece görseli yüklenemedi: gündüz kalır, düğme geri döner (kırık görsel gösterilmez).
				dugme.setAttribute( 'aria-pressed', 'false' );
				hucre.classList.remove( 'is-gece-hazir', 'is-gece' );
			} );
		} );
	} );
}() );
