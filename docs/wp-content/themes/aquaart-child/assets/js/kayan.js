/**
 * Ana sayfa kayan yazısının durdur düğmesi (WCAG 2.2.2: kendiliğinden hareket eden içerik durdurulabilir).
 * Düğme HTML'de gizli gelir; JS yoksa görünmez, şerit fareyle ve odakla yine durur (anasayfa.css).
 * Basılı düğme (aria-pressed="true") şeride sb-kayan--durdu ekler; akış CSS'te duraklar.
 */
( function () {
	'use strict';

	Array.prototype.forEach.call( document.querySelectorAll( '.sb-kayan__bant' ), function ( bant ) {
		var dugme = bant.querySelector( '.sb-kayan__dugme' );
		if ( ! dugme ) {
			return;
		}
		dugme.hidden = false;
		dugme.addEventListener( 'click', function () {
			var durdu = 'true' !== dugme.getAttribute( 'aria-pressed' );
			dugme.setAttribute( 'aria-pressed', String( durdu ) );
			bant.classList.toggle( 'sb-kayan--durdu', durdu );
		} );
	} );
}() );
