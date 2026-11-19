/**
 * Ana sayfa kategori slider'ı (template-parts/anasayfa/slider.php; spec §5).
 * - 6 sn'de bir sonraki slayta geçer; fare üstündeyken ya da odak içerideyken bekler; durdur düğmesi
 *   (WCAG 2.2.2) geçişi kalıcı durdurur, oynat askıyı da kaldırır (odak düğmede kalsa bile geçiş başlar;
 *   final review I1). "Hareketi azalt"ta başlangıçta durdurulmuş, kaydırma anlık.
 * - Düğmenin adı durumu söyler ("Slaytları durdur" / "Slaytları oynat"), aria-pressed yok (APG carousel;
 *   final review M5). Geçiş beklerken iz aria-live="polite" (elle değişen slayt okunur), dönerken "off" (M6).
 * - Oklar ve noktalar izi kaydırır (scrollTo); dokunmatikte ve iz panelinde iz elle kaydırılır: kaydırma
 *   başlar başlamaz gidilen yöndeki nokta etkin görünür (owner 2026-10-30), etkin slayt kaydırma durunca
 *   konumdan kesinleşir (yarım bırakılan kaydırma geri döner).
 * - Yalnız görünen slayt erişilebilirlik ağacında: öbürlerine inert. JS yoksa hiçbiri inert değil ve
 *   kontroller gizli (.sb-slider--js'siz, anasayfa.css).
 */
( function () {
	'use strict';

	var ARALIK = 6000;
	var ESIK = 0.02; // Elle kaydırmanın "başladı" sayıldığı yol: slayt genişliğinin %2'si.
	var azalt = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	Array.prototype.forEach.call( document.querySelectorAll( '[data-sb-slider]' ), function ( kok ) {
		var iz = kok.querySelector( '.sb-slider__iz' );
		var slaytlar = iz ? Array.prototype.slice.call( iz.children ) : [];
		var noktalar = Array.prototype.slice.call( kok.querySelectorAll( '.sb-slider__nokta' ) );
		var sayacYeri = kok.querySelector( '.sb-slider__sayac' ); // 768 px'in altında noktaların yerindeki "1 / N" (aria-hidden: canlı bölge zaten okur).
		var durdur = kok.querySelector( '.sb-slider__durdur' );
		if ( slaytlar.length < 2 || ! durdur ) {
			return;
		}

		var etkin = 0;
		var durdu = azalt.matches; // Kullanıcının durdur/oynat seçimi.
		var askida = false; // Fare üstünde ya da odak içeride.
		var oynatildi = false; // Oynat'a basıldı ve odak hâlâ o düğmede: bu odak bekletmez.
		var sayac = null;
		var bekleme = null;
		var programatik = false; // git()'in kaydırması sürüyor: konum canlı okunmaz, yalnız durunca.
		var elle = false; // Bu kaydırmada iz elle eşiği aştı: durunca otomatik geçiş sayacı baştan başlar.

		// Nokta ve sayaç elle kaydırma sürerken etkin slayttan önde olabilir (gosterilen); inert yalnız
		// kesinleşen slayta göre — kaydırma ortasında hâlâ büyük kısmı görünen slayt erişilebilir kalır.
		function guncelle( gosterilen ) {
			var g = undefined === gosterilen ? etkin : gosterilen;
			slaytlar.forEach( function ( slayt, i ) {
				slayt.inert = i !== etkin;
			} );
			if ( sayacYeri ) {
				sayacYeri.textContent = ( g + 1 ) + ' / ' + slaytlar.length;
			}
			noktalar.forEach( function ( nokta, i ) {
				if ( i === g ) {
					nokta.setAttribute( 'aria-current', 'true' );
				} else {
					nokta.removeAttribute( 'aria-current' );
				}
			} );
		}

		function git( i ) {
			etkin = ( i + slaytlar.length ) % slaytlar.length;
			guncelle();
			// Zaten hedefteyse kaydırma olayı gelmez; bayrak kalırsa sonraki elle kaydırma canlı okunmazdı.
			programatik = Math.abs( iz.scrollLeft - etkin * iz.clientWidth ) > 1;
			iz.scrollTo( { left: etkin * iz.clientWidth, behavior: azalt.matches ? 'auto' : 'smooth' } );
		}

		// Elle geçişten sonra sayaç baştan: sonraki otomatik geçiş tam 6 sn sonra.
		function kur() {
			window.clearInterval( sayac );
			sayac = window.setInterval( function () {
				if ( ! durdu && ! askida && ! document.hidden ) {
					git( etkin + 1 );
				}
			}, ARALIK );
		}

		function canliYaz() {
			iz.setAttribute( 'aria-live', durdu || askida ? 'polite' : 'off' );
		}

		function askiya( deger ) {
			askida = deger;
			canliYaz();
		}

		function durumuYaz() {
			durdur.setAttribute( 'aria-label', kok.getAttribute( durdu ? 'data-oynat' : 'data-durdur' ) );
			durdur.classList.toggle( 'sb-slider__durdur--durdu', durdu );
			canliYaz();
		}

		kok.querySelector( '.sb-slider__ok--onceki' ).addEventListener( 'click', function () {
			git( etkin - 1 );
			kur();
		} );
		kok.querySelector( '.sb-slider__ok--sonraki' ).addEventListener( 'click', function () {
			git( etkin + 1 );
			kur();
		} );
		noktalar.forEach( function ( nokta, i ) {
			nokta.addEventListener( 'click', function () {
				git( i );
				kur();
			} );
		} );
		durdur.addEventListener( 'click', function () {
			durdu = ! durdu;
			// Açıkça "oynat" denince askı kalkar: tıklanan düğmedeki odak geçişi bekletmesin. Sonraki fare
			// girişi ya da odak yine bekletir.
			oynatildi = ! durdu;
			if ( oynatildi ) {
				askida = false;
			}
			durumuYaz();
			kur();
		} );

		kok.addEventListener( 'mouseenter', function () {
			askiya( true );
		} );
		kok.addEventListener( 'mouseleave', function () {
			askiya( kok.contains( document.activeElement ) && ! ( oynatildi && document.activeElement === durdur ) );
		} );
		kok.addEventListener( 'focusin', function () {
			askiya( true );
		} );
		kok.addEventListener( 'focusout', function ( e ) {
			if ( e.target === durdur ) {
				oynatildi = false;
			}
			if ( ! e.relatedTarget || ! kok.contains( e.relatedTarget ) ) {
				askiya( kok.matches( ':hover' ) );
			}
		} );

		// Elle kaydırma: başlar başlamaz gidilen yöndeki slayt görünür (ataletli iz paneli kaydırmasında
		// nokta ancak slayt bitince değişiyordu); kaydırma durunca etkin slayt konumdan kesinleşir.
		iz.addEventListener( 'scroll', function () {
			var konum = iz.scrollLeft / iz.clientWidth;
			if ( ! programatik && Math.abs( konum - etkin ) > ESIK ) {
				var yon = konum > etkin ? Math.ceil( konum - ESIK ) : Math.floor( konum + ESIK );
				// Kaydırma sürerken sayaç dolmasın (slider kullanıcının elinden atlardı); durunca kur() yeniden kurar.
				window.clearInterval( sayac );
				elle = true;
				guncelle( Math.max( 0, Math.min( slaytlar.length - 1, yon ) ) );
			}
			window.clearTimeout( bekleme );
			bekleme = window.setTimeout( function () {
				var i = Math.round( iz.scrollLeft / iz.clientWidth );
				programatik = false;
				if ( i >= 0 && i < slaytlar.length ) {
					etkin = i;
				}
				guncelle();
				// Ok gibi elle geçiş de sayacı baştan başlatır (final review M1); yerinde kalan kaydırma
				// olayı (yükleme, yeniden boyutlandırma) başlatmaz.
				if ( elle ) {
					elle = false;
					kur();
				}
			}, 120 );
		}, { passive: true } );

		// Genişlik değişince iz etkin slaytta kalır.
		window.addEventListener( 'resize', function () {
			iz.scrollTo( { left: etkin * iz.clientWidth, behavior: 'auto' } );
		} );

		kok.classList.add( 'sb-slider--js' );
		durumuYaz();
		guncelle();
		kur();
	} );
}() );
