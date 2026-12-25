# Zinciri Kırma

Günlük bir hedefi haftalık halkalarla izleyen, Türkçe bir web uygulaması. HTML, CSS, JavaScript ve SVG kullanır. Derleme, veritabanı ve sunucu kodu gerektirmez.

## Başlangıç

- Uygulamayı açmak için `index.html` dosyasını açın.
- Sağ üstteki ay ve güneş simgeleriyle koyu ve açık tema arasında geçiş yapın.
- Kalem simgesiyle günlük hedefinizi değiştirin. Adını değiştirmeniz mevcut kayıtları korur.
- Günlük hedefinize ulaştığınızda **Yapıldı** düğmesine basın. Gece yarısına kadar işlemi geri alabilirsiniz.
- **Tüm zinciri gör** düğmesiyle yıla bakın. Yılı oklarla değiştirin. Bir hafta seçerek ayrıntılarını açın.

## Halkalarım

**Halkalarım → Yeni halka** ile bir ad ve tür seçin. Her hedefin kendi günleri, yıllık zinciri ve kesintisiz gün serisi bulunur. Listedeki bir hedefi seçtiğinizde yalnızca o hedefin kaydını düzenlersiniz. Tema ve animasyon tercihi tüm hedeflere uygulanır.

- **Haftalık** hedefte pazartesiden pazara en az dört gün yeterlidir. Ek günler de toplamda sayılır.
- **Günlük** hedefte yedi günün tamamı gerekir. Her gün eşit bir dilimle gösterilir.
- Hafta ortasında eklenen hedeflerde geriye dönük eksik gün oluşmaz. Kısa ilk haftada da başarı eşiği aynı kalır. Seri, hedef türünden bağımsız olarak kesintisiz gün sayısını gösterir.
- Kalem simgesiyle adı ve türü düzenleyebilirsiniz. Tür değişikliği eski işaretleri korur ve haftalık başarıyı yeniden hesaplar.

## Günler ve haftalar

Takip 1 Ocak 2027 Cuma günü Türkiye saatiyle 00.00’da başlar. Bu tarihe kadar başlangıca kalan süre görünür. Ardından günlük sayaç ve **Yapıldı** düğmesi etkinleşir. Yıllık gösterge bugünü de sayar. 1 Ocak’ta 365/365, 31 Aralık’ta 1/365 gösterir. Saat, cihazın saatinden alınır ve `Europe/Istanbul` saat dilimine çevrilir. Her gün 00.00'da yeni gün başlar. Sayfa kapalıyken geçen günlerin durumu yeniden açılışta hesaplanır.

Haftalık türde pazartesiden perşembeye kadar olan günler, sağ üstten başlayıp saat yönünde ilerleyen dört çeyreğe karşılık gelir. Cuma, cumartesi ve pazar soldan sağa üç kısa çizgiyle gösterilir. Tamamlanan günler turuncu, kaçırılan günler kırmızıdır. Seçilen türün hedefi tamamlanınca yıllık görünümde halkanın içi taranır.

Takvim yılının ilk gününü içeren hafta 1. halkadır. Sonraki halkalar pazartesi günleri başlar. 2027’de ilk halka 1–3 Ocak’ı, ikinci halka 4–10 Ocak’ı kapsar. 53. halka 31 Aralık’ta biter. Yıllık istatistikler yalnızca ilgili takvim yılını kapsar.

## Günün sözü

1 Ocak 2027’den itibaren Türkiye saatiyle her gece 00.00’da bir alıntı açılır. Sayfa kapalı olsa da sözün tarihi değişmez. Bir günü tamamlamış olma koşulu yoktur. 2027’de 365 farklı söz gösterilir. Seçki 366 günlük döngüyle devam eder.

- Masaüstünde sağ alt köşede, telefonda düğmelerin altında günün sözünü okuyabilirsiniz. Harfler SVG kalem çizgileriyle yazılır. Hareketi azaltırsanız yazı doğrudan görünür.
- **Haftanın sözleri** ile bugüne kadar açılan sözleri görebilirsiniz. Yıllık görünümde geçmiş bir halkaya dokunduğunuzda arşiv açılır. Kitap adları kaynak bağlantısıdır.
- Gelecek haftalarda sadece tarihler ve kilit bilgisi görünür. Dosyalar statiktir. Kaynak dosyasını incelemek veya cihaz saatini değiştirmek bu sınırı aşabilir. Gerçek bir yayın ambargosu için henüz açılmamış metinleri sunucuda tutmak gerekir.

Türkçe kaynaklar arasında [BKM Kitap](https://www.bkmkitap.com/blog/moral-ve-motivasyonunuzu-yukseltecek-kitap-cumleleri), [Barış Ege](https://barisege.com/blog-en-sevdigim-kitaplardan-alintilar-1), [Parana Yayınları](https://paranayayinlari.com/kitap/kucuk-prens/) ve [1000Kitap](https://1000kitap.com/gonderi/191860960) bulunur. Klasiklerden seçilen kısa bölümler [Project Gutenberg](https://www.gutenberg.org/) üzerindeki İngilizce metinlerden bu uygulama için Türkçeye çevrilmiştir. İfadeler basılı çevirilerden farklı olabilir.

## Kayıtlar

Her hedefin adı, türü, başlangıç tarihi, tamamlanan günler, tema ve animasyon tercihi tarayıcının `localStorage` alanına `zinciri-kirma.v2` anahtarıyla JSON olarak yazılır. İlk açılışta eski `zinciri-kirma.v1` kayıtları haftalık türdeki ilk halkaya aktarılır. Eski kayıt silinmez. 2027 öncesi kayıtlar seriye dahil edilmez. İşaretlenmeyen günler 1 Ocak 2027’den itibaren kırmızı gösterilir. Uygulama bu kayıtları bir sunucuya göndermez. Site verilerini silmek kayıtları da siler. Veriler cihazlar, tarayıcılar veya yerel dosya ile yayımlanan site arasında aktarılmaz. Kalıcı takip için uygulamayı hep aynı site adresinden kullanın.

## GitHub Pages

1. Bu klasörün içeriğini, `index.html` deponun kökünde olacak biçimde yükleyin. `fonts` klasörünü koruyun.
2. Depodaki GitHub Pages ayarlarında yayın kaynağı olarak dosyaların bulunduğu dalı ve kök klasörü seçin.
3. Yayımlanan bağlantıdan siteyi açın.

## Tasarım

Haftalık halkalar ve sonsuzluk biçimi Barış Özcan'ın *Zinciri Kırma 2027* takviminden uyarlandı. DM Sans yazı tipi yerel olarak sunulur. SIL Open Font License metni `fonts/LICENSE` dosyasındadır.
