/**
 * Değişken ürünün fiyat satırı seçimle değişir (owner 2026-11-30: "Hangi seçenek default olarak geliyorsa o görünsün.
 * Varyasyona tıklandığında fiyat değişsin."). Sunucu başlığın altındaki satırı varsayılan seçeneğin fiyatıyla basar
 * (inc/magaza.php sb_varsayilan_varyasyon_fiyat_html). WC seçilen varyasyonun fiyatını formun altındaki
 * `.woocommerce-variation-price`'a basıyordu; o alan gizlidir (urun.css), aynı HTML bu satıra yazılır.
 * WC aynı fiyatlı varyasyonlarda price_html'i boş bırakır (birim fiyat yoksa): satır zaten doğru, dokunulmaz.
 * "Temizle" ve eksik/geçersiz seçim (WC reset_data) satırı sunucunun bastığı varsayılana döndürür.
 * Satır aria-live="polite": WC'nin formdaki duyurusu (role="alert") fiyatı artık içermiyor.
 */
( function () {
	'use strict';

	var $ = window.jQuery;
	var form = document.querySelector( '.sb-urun__ozet form.variations_form' );
	var satir = document.querySelector( '.sb-urun__ozet > p.price' );
	if ( ! $ || ! form || ! satir ) {
		return;
	}
	var varsayilan = satir.innerHTML;
	satir.setAttribute( 'aria-live', 'polite' );

	// Aynı içerik yeniden yazılmaz: açılıştaki varsayılan seçim ve aynı seçeneğe tıklama duyuru üretmesin.
	function yaz( html ) {
		if ( satir.innerHTML !== html ) {
			satir.innerHTML = html;
		}
	}

	$( form ).on( 'found_variation', function ( olay, varyasyon ) {
		if ( ! varyasyon || ! varyasyon.price_html ) {
			return;
		}
		var kap = document.createElement( 'div' );
		kap.innerHTML = varyasyon.price_html;
		var fiyat = kap.querySelector( '.price' );
		yaz( fiyat ? fiyat.innerHTML : kap.innerHTML );
	} );
	$( form ).on( 'reset_data', function () {
		yaz( varsayilan );
	} );
}() );
