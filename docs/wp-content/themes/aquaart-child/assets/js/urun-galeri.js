/**
 * Ürün galerisi (spec §4.3): dikey küçük görsel şeridi, oklar, renk seçimiyle eşitleme.
 * Kaynak: nostaljikradyo-child/assets/js/urun-galeri.js — jQuery'den vanilla'ya
 * çevrildi; jQuery yalnız WC'nin varyasyon olaylarını (found_variation, reset_data)
 * dinlemek için, varsa.
 *
 * - Küçük görsel ana görseli değiştirir; oklar listede ileri/geri gider, uçta döner.
 * - Renk seçilince şerit o varyasyonun listesiyle yeniden kurulur; veri
 *   inc/varyasyon-galeri.php'den: variation.sb_galeri = [{ buyuk, srcset, kucuk, alt, tam, tam_g, tam_y }].
 *   "Temizle" (reset_data) açılıştaki listeye döner. Liste aynıysa şerit yeniden
 *   kurulmaz: WC sayfa açılışında varsayılan varyasyon için de found_variation
 *   tetikliyor; boşuna kurmak ana görselin sunucu srcset'ini atıp LCP'yi geciktirirdi.
 * - Tam ekran (spec P3): ana görsele tık/Enter WC'nin PhotoSwipe'ını (4.1.1) bütün öğelerle açar;
 *   tam ekran görseli sb-urun-tam (kırpmasız; yoksa tam boy). Esc kapatır, odak düğmeye döner.
 *   768 px altında ana görselde yatay kaydırma (pointer olayları, eşik 40 px) sonraki/önceki görsele
 *   geçer; küçükler altta yatay şerit (css). Ürün videosu son öğedir: küçüğüne basınca sahnede
 *   <video> görünür (preload none, otomatik oynatma yok); tam ekranda da son slayttır.
 * - Düğümler DOM API ile kurulur: alt metni yönetimden gelir, HTML dizesi birleştirmek
 *   enjeksiyona açıktı (nostaljikradyo notu).
 * JS yokken küçükler ve ana görsel görünür; oklar sunucudan `hidden` gelir.
 */
( function () {
	'use strict';

	var galeri = document.querySelector( '[data-sb-galeri]' );
	var serit = galeri && galeri.querySelector( '[data-sb-galeri-kucukler]' );
	var ana = galeri && galeri.querySelector( '[data-sb-galeri-ana]' );
	if ( ! serit || ! ana ) {
		return;
	}
	var oklar = Array.prototype.slice.call( galeri.querySelectorAll( '[data-sb-galeri-ok]' ) );
	var urunAdi = galeri.getAttribute( 'data-sb-urun-adi' ) || '';
	var sahne = galeri.querySelector( '.sb-urun__sahne' );
	var buyut = galeri.querySelector( '[data-sb-galeri-buyut]' );
	var video = galeri.querySelector( '[data-sb-galeri-video]' );
	var videoKucuk = serit.querySelector( '[data-sb-galeri-video-kucuk]' );

	var baslangic = Array.prototype.map.call( serit.querySelectorAll( '[data-sb-galeri-kucuk]' ), function ( dugme ) {
		var img = dugme.querySelector( 'img' );
		return {
			buyuk: dugme.getAttribute( 'data-buyuk' ) || '',
			srcset: dugme.getAttribute( 'data-srcset' ) || '',
			kucuk: img ? img.getAttribute( 'src' ) || '' : '',
			alt: dugme.getAttribute( 'data-alt' ) || '',
			tam: dugme.getAttribute( 'data-tam' ) || '',
			tam_g: parseInt( dugme.getAttribute( 'data-tam-g' ), 10 ) || 0,
			tam_y: parseInt( dugme.getAttribute( 'data-tam-y' ), 10 ) || 0,
		};
	} );
	var liste = baslangic.slice();
	// Öğe sırası: görseller, sonda (varsa) video. Yalnız videolu üründe video sahnede açık gelir.
	var aktif = video && ! video.hidden ? liste.length : 0;

	function toplam() {
		return liste.length + ( video ? 1 : 0 );
	}

	function videoSirasi() {
		return video ? liste.length : -1;
	}

	function videoGorunur() {
		return !! video && ! video.hidden;
	}

	// Sahnede video ile ana görsel arasında geçiş; tam ekran düğmesi yalnız görselde görünür.
	function sahneAyarla( videoda ) {
		if ( video ) {
			if ( videoda ) {
				gecisiBitir();
			} else {
				video.pause();
			}
			video.hidden = ! videoda;
			ana.hidden = videoda || ! liste.length && !! video;
		}
		if ( buyut ) {
			buyut.hidden = videoda || ! liste.length || ! tamEkranHazir();
		}
	}

	function gorseliUygula( oge, g ) {
		if ( g.srcset ) {
			oge.setAttribute( 'srcset', g.srcset );
		} else {
			oge.removeAttribute( 'srcset' );
		}
		oge.setAttribute( 'src', g.buyuk );
		oge.setAttribute( 'alt', g.alt || urunAdi );
	}

	// Kayarak geçiş (owner isteği 2026-10-01): yeni görsel ileri giderken sağdan, geri giderken soldan
	// kayarak girer; eskisi ters yöne çekilir. Yeni görsel yüklenmeden kaymaz (boş kare yok); hızlı
	// art arda tıkta önceki geçiş hemen bitirilir, yalnız son görsel kalır. Hareketi azalt açıksa
	// anlık takas; sayfa ilk açılışta animasyon yok. (Önceki kararma denemesi owner'a beğenilmedi.)
	var azalt = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' );
	var geciste = null;

	function gecisiBitir() {
		if ( geciste ) {
			geciste();
			geciste = null;
		}
	}

	function kaydirarakDegistir( g, yon ) {
		gecisiBitir();
		var eski = ana;
		var yeni = eski.cloneNode( false );
		yeni.removeAttribute( 'fetchpriority' );
		yeni.removeAttribute( 'loading' );
		gorseliUygula( yeni, g );
		eski.parentNode.insertBefore( yeni, eski.nextSibling );
		ana = yeni;

		var bitti = false;
		function bitir() {
			if ( bitti ) {
				return;
			}
			bitti = true;
			yeni.style.transform = '';
			if ( eski.parentNode ) {
				eski.parentNode.removeChild( eski );
			}
		}
		geciste = bitir;

		function baslat() {
			if ( bitti || ! yeni.animate ) {
				bitir();
				return;
			}
			var sure = { duration: 450, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' };
			yeni.animate( [ { transform: 'translateX(' + ( yon * 100 ) + '%)' }, { transform: 'translateX(0)' } ], sure );
			var cikis = eski.animate( [ { transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(' + ( -yon * 30 ) + '%)', opacity: 0.4 } ], sure );
			cikis.onfinish = bitir;
		}
		// Yüklenene kadar eski görsel yerinde kalır; yüklenmezse 800 ms sonra yine de kayar.
		yeni.style.transform = 'translateX(' + ( yon * 100 ) + '%)';
		var basladi = false;
		function bir() {
			if ( basladi ) {
				return;
			}
			basladi = true;
			baslat();
		}
		if ( yeni.complete && yeni.naturalWidth ) {
			bir();
		} else {
			yeni.addEventListener( 'load', bir, { once: true } );
			yeni.addEventListener( 'error', bir, { once: true } );
			window.setTimeout( bir, 800 );
		}
	}

	// yon: ok tıklamasında okun yönü (+1 sonraki: sağdan; -1 önceki: soldan; uçta başa dönse de aynı);
	// küçük görsel tıklamasında verilmez, indeks karşılaştırılır.
	function goster( sira, yon ) {
		var n = toplam();
		if ( ! n ) {
			return;
		}
		var onceki = aktif;
		aktif = ( sira + n ) % n;
		var videoda = aktif === videoSirasi();
		var videodaydi = videoGorunur();
		sahneAyarla( videoda );
		if ( ! videoda ) {
			var g = liste[ aktif ];
			if ( videodaydi || ( azalt && azalt.matches ) ) {
				gecisiBitir();
				gorseliUygula( ana, g );
			} else if ( aktif !== onceki || ana.getAttribute( 'src' ) !== g.buyuk ) {
				kaydirarakDegistir( g, yon || ( aktif >= onceki ? 1 : -1 ) );
			}
		}
		Array.prototype.forEach.call( serit.children, function ( dugme, i ) {
			if ( i === aktif ) {
				dugme.setAttribute( 'aria-current', 'true' );
			} else {
				dugme.removeAttribute( 'aria-current' );
			}
		} );
	}

	function oklariAyarla() {
		serit.hidden = toplam() < 2;
		oklar.forEach( function ( ok ) {
			ok.hidden = toplam() < 2;
		} );
	}

	function ayni( a, b ) {
		return a.length === b.length && a.every( function ( g, i ) {
			return g.buyuk === b[ i ].buyuk && g.kucuk === b[ i ].kucuk;
		} );
	}

	function kur( yeni ) {
		if ( ayni( yeni, liste ) ) {
			return;
		}
		liste = yeni.slice();
		serit.textContent = '';
		liste.forEach( function ( g, i ) {
			var dugme = document.createElement( 'button' );
			dugme.type = 'button';
			dugme.className = 'sb-urun__kucuk';
			dugme.setAttribute( 'data-sb-galeri-kucuk', String( i ) );
			dugme.setAttribute( 'data-buyuk', g.buyuk || '' );
			dugme.setAttribute( 'data-srcset', g.srcset || '' );
			dugme.setAttribute( 'data-alt', g.alt || '' );
			dugme.setAttribute( 'data-tam', g.tam || '' );
			dugme.setAttribute( 'data-tam-g', String( g.tam_g || 0 ) );
			dugme.setAttribute( 'data-tam-y', String( g.tam_y || 0 ) );
			dugme.setAttribute( 'aria-label', ( i + 1 ) + '. görsel' );
			var img = document.createElement( 'img' );
			img.src = g.kucuk || '';
			img.alt = '';
			img.width = 200;
			img.height = 240;
			dugme.appendChild( img );
			serit.appendChild( dugme );
		} );
		// Video renge bağlı değil: şerit yeniden kurulunca yine son öğe.
		if ( videoKucuk ) {
			serit.appendChild( videoKucuk );
		}
		oklariAyarla();
		goster( 0 );
	}

	serit.addEventListener( 'click', function ( olay ) {
		var dugme = olay.target.closest( '[data-sb-galeri-kucuk]' );
		if ( dugme ) {
			goster( parseInt( dugme.getAttribute( 'data-sb-galeri-kucuk' ), 10 ) || 0 );
		} else if ( videoKucuk && olay.target.closest( '[data-sb-galeri-video-kucuk]' ) ) {
			goster( videoSirasi() );
		}
	} );
	oklar.forEach( function ( ok ) {
		ok.addEventListener( 'click', function () {
			var n = parseInt( ok.getAttribute( 'data-sb-galeri-ok' ), 10 ) || 1;
			goster( aktif + n, n > 0 ? 1 : -1 );
		} );
	} );
	oklariAyarla();

	// --- Tam ekran (PhotoSwipe) ---
	function tamEkranHazir() {
		return !! ( window.PhotoSwipe && window.PhotoSwipeUI_Default && document.querySelector( '.pswp' ) );
	}

	function videoSlayti() {
		var kap = document.createElement( 'div' );
		kap.className = 'sb-urun__tam-video';
		var v = document.createElement( 'video' );
		v.controls = true;
		v.setAttribute( 'preload', 'none' );
		v.setAttribute( 'playsinline', '' );
		if ( video.getAttribute( 'poster' ) ) {
			v.setAttribute( 'poster', video.getAttribute( 'poster' ) );
		}
		v.setAttribute( 'src', video.getAttribute( 'src' ) || '' );
		v.setAttribute( 'aria-label', 'Ürün videosu' );
		kap.appendChild( v );
		return kap;
	}

	// PhotoSwipe stilleri ertelenmiş yüklenir (media=print, onload'da all; hata olursa inc/urun.php'deki onerror
	// data-hata koyar): durum betik açılırken okunur, olaylar hemen dinlenir; tık sonradan gelse de sonuç bilinir.
	// Stiller gelmediyse galeri stilsiz açılmaz; yedek: ana görselin tam boy adresi aynı sekmede açılır.
	var stilLinkleri = Array.prototype.slice.call( document.querySelectorAll( 'link[rel="stylesheet"][id^="photoswipe"]' ) );
	var stilHata = stilLinkleri.some( function ( l ) {
		return l.hasAttribute( 'data-hata' );
	} );
	var stilBeklenen = 0;
	var stilBekleyenler = [];
	stilLinkleri.forEach( function ( l ) {
		if ( l.hasAttribute( 'data-hata' ) || l.media !== 'print' || l.sheet ) {
			return; // hata kaydı yukarıda; ya da zaten yüklendi
		}
		stilBeklenen++;
		l.addEventListener( 'load', function () {
			stilBeklenen--;
			if ( ! stilBeklenen && ! stilHata ) {
				stilBekleyenler.splice( 0 ).forEach( function ( f ) {
					f( true );
				} );
			}
		}, { once: true } );
		l.addEventListener( 'error', function () {
			stilHata = true;
			stilBekleyenler.splice( 0 ).forEach( function ( f ) {
				f( false );
			} );
		}, { once: true } );
	} );

	function tamEkranYedek() {
		var g = liste[ Math.min( aktif, liste.length - 1 ) ];
		var adres = g && ( g.tam || g.buyuk );
		if ( adres ) {
			window.location.href = adres;
		}
	}

	function tamEkranStilleriniBekle( devam ) {
		if ( stilHata ) {
			tamEkranYedek();
		} else if ( ! stilBeklenen ) {
			devam();
		} else if ( ! stilBekleyenler.length ) {
			stilBekleyenler.push( function ( tamam ) {
				if ( tamam ) {
					devam();
				} else {
					tamEkranYedek();
				}
			} );
		}
	}

	function tamEkranAc() {
		if ( ! tamEkranHazir() || ! liste.length ) {
			return;
		}
		tamEkranStilleriniBekle( tamEkranKur );
	}

	function tamEkranKur() {
		var ogeler = liste.map( function ( g ) {
			return { src: g.tam || g.buyuk, w: g.tam_g || 1200, h: g.tam_y || 1500, msrc: g.buyuk };
		} );
		if ( video ) {
			ogeler.push( { html: videoSlayti() } );
		}
		var kok = document.querySelector( '.pswp' );
		var sade = azalt && azalt.matches;
		var pswp = new window.PhotoSwipe( kok, window.PhotoSwipeUI_Default, ogeler, {
			index: Math.min( aktif, liste.length - 1 ),
			history: false,
			shareEl: false,
			captionEl: false,
			fullscreenEl: false,
			bgOpacity: 0.92,
			showHideOpacity: true,
			showAnimationDuration: sade ? 0 : 250,
			hideAnimationDuration: sade ? 0 : 250,
		} );
		// Slayt değişince çalan video durur; kapanınca odak ana görsel düğmesine döner.
		function videolariDurdur() {
			Array.prototype.forEach.call( kok.querySelectorAll( 'video' ), function ( v ) {
				v.pause();
			} );
		}
		// Odak katmanın içinde kalır: .pswp aria-modal="true", ama PhotoSwipe 4 Tab'ı ele almaz; Tab arkadaki sayfaya çıkardı.
		function odakKapani( olay ) {
			if ( olay.key !== 'Tab' ) {
				return;
			}
			var ogeler = Array.prototype.filter.call( kok.querySelectorAll( 'button, a[href], video[controls], [tabindex]:not([tabindex="-1"])' ), function ( e ) {
				// visibility:hidden (dokunmatik cihazda PhotoSwipe okları) odaklanamaz; kutusu olsa da sayılmaz.
				return ! e.disabled && e.getClientRects().length > 0 && window.getComputedStyle( e ).visibility !== 'hidden';
			} );
			if ( ! ogeler.length ) {
				olay.preventDefault();
				kok.focus();
				return;
			}
			var ilk = ogeler[ 0 ];
			var son = ogeler[ ogeler.length - 1 ];
			var simdiki = document.activeElement;
			if ( ! kok.contains( simdiki ) || simdiki === kok ) {
				olay.preventDefault();
				( olay.shiftKey ? son : ilk ).focus();
			} else if ( olay.shiftKey && simdiki === ilk ) {
				olay.preventDefault();
				son.focus();
			} else if ( ! olay.shiftKey && simdiki === son ) {
				olay.preventDefault();
				ilk.focus();
			}
		}
		document.addEventListener( 'keydown', odakKapani, true );
		pswp.listen( 'beforeChange', videolariDurdur );
		// PhotoSwipe kapanınca video düğümünü yerinde bırakır; durdurulmazsa ses arkada çalar.
		pswp.listen( 'close', videolariDurdur );
		pswp.listen( 'destroy', function () {
			document.removeEventListener( 'keydown', odakKapani, true );
			videolariDurdur();
			if ( buyut && ! buyut.hidden ) {
				buyut.focus( { preventScroll: true } );
			}
		} );
		pswp.init();
	}

	if ( buyut ) {
		buyut.addEventListener( 'click', function () {
			if ( ! suruklendi ) {
				tamEkranAc();
			}
		} );
		sahneAyarla( videoGorunur() );
	}

	// --- 768 px altında ana görselde yatay kaydırma (eşik 40 px) ---
	var mobil = window.matchMedia && window.matchMedia( '(max-width: 767.98px)' );
	var basla = null;
	var suruklendi = false;

	if ( sahne ) {
		sahne.addEventListener( 'pointerdown', function ( olay ) {
			basla = mobil && mobil.matches && ! olay.target.closest( 'video, .sb-urun__ok' ) ? { x: olay.clientX, y: olay.clientY } : null;
		} );
		sahne.addEventListener( 'pointerup', function ( olay ) {
			var b = basla;
			basla = null;
			if ( ! b || toplam() < 2 ) {
				return;
			}
			var dx = olay.clientX - b.x;
			var dy = olay.clientY - b.y;
			// 10 px'ten fazla sürüklenen dokunuş tık sayılmaz: bitişinde tarayıcının atacağı tık tam ekranı açmasın.
			if ( Math.abs( dx ) >= 10 || Math.abs( dy ) >= 10 ) {
				suruklendi = true;
				window.setTimeout( function () {
					suruklendi = false;
				}, 300 );
			}
			if ( Math.abs( dx ) >= 40 && Math.abs( dx ) > Math.abs( dy ) ) {
				goster( aktif + ( dx < 0 ? 1 : -1 ), dx < 0 ? 1 : -1 );
			}
		} );
		sahne.addEventListener( 'pointercancel', function () {
			basla = null;
		} );
	}

	var $ = window.jQuery;
	var form = document.querySelector( 'form.variations_form' );
	if ( ! $ || ! form ) {
		return;
	}
	$( form ).on( 'found_variation', function ( olay, varyasyon ) {
		if ( varyasyon && varyasyon.sb_galeri && varyasyon.sb_galeri.length ) {
			kur( varyasyon.sb_galeri );
		}
	} );
	$( form ).on( 'reset_data', function () {
		kur( baslangic );
	} );
	// WC stok/fiyat alanını slideDown/slideUp ile açıyor; 200 ms'lik yükseklik animasyonu
	// sepet satırını itip geri çekiyordu (nostaljikradyo urun-galeri.js:128-136).
	$( form ).on( 'show_variation hide_variation', function () {
		$( form ).find( '.woocommerce-variation' ).stop( true, true );
	} );
}() );
