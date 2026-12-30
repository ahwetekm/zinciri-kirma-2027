# Zinciri Kırma

Hedeflerini haftalık halkalarla izle. Türkçe web uygulaması derleme gerektirmez.

## iPhone’a kurulum

1. Safari’de [Zinciri Kırma’yı aç](https://zinciri-kirma-2027.vercel.app/).
2. **Paylaş → Ana Ekrana Ekle** yolunu izle. Görünüyorsa **Web Uygulaması Olarak Aç** seçeneğini açık tut ve **Ekle**’ye dokun.
3. Ana ekrandaki **Zincir** simgesini ilk kez internete bağlıyken aç. Sonraki açılışlarda uygulama dosyaları önbellekte kaldığı sürece günlük takip çevrimdışı çalışır.

**Bugün** ile bu haftaya dön, **Zincir** ile yılı incele, **Halkalar** ile hedeflerini yönet. **Birlikte** sekmesinde hesap oluşturup cihazlarını eşitle veya bir arkadaşınla eşleş. Android ve macOS için sunucu adresi `https://zinciri-kirma-2027.vercel.app`. Safari ve ana ekrandaki uygulama ayrı kayıt alanlarına sahip olabilir.

## Turso ve çift zinciri

Telefonda **Birlikte** sekmesinden, masaüstünde üst menüdeki iki kişi simgesinden, Android’de ana ekrandan, Mac’te kenar çubuğundan **Çift zinciri** bölümünü aç. Web ve API aynı adreste çalışır. Uygulamalara bu adresi HTTPS olarak gir.

1. Her kişi kendi e-postası ve şifresiyle ayrı hesap oluşturur. Kendi cihazlarında aynı hesapla giriş yap. Giriş yaptığında cihazdaki tüm yerel halkalar hesapla birleştirilir. Eski hesap açıksa **E-postama bağla** ile taşı. Başka cihazda önceki anahtarın varsa **Eski hesabımı taşı** ile bağla. Taşıma sonrasında diğer cihazlarda e-posta ile yeniden giriş yap.
2. Biriniz **Davet oluştur** ile 24 saat geçerli, tek kullanımlık kodu paylaşır. Diğeriniz kendi hesabında kodla katılır. Yeni davet önceki kodu iptal eder.
3. İkiniz de mevcut ve yeni tüm hedeflerin adını, bugünkü işareti, haftalık ilerlemeyi, seriyi ve toplam gün sayısını görürsünüz. Karşı taraf yalnızca özetleri okuyabilir. Her hesap aynı anda tek kişiyle eşleşebilir.
4. **Paylaşımı sonlandır** iki tarafın erişimini keser. Önceden alınmış özetler sonraki eşitlemeye kadar görünebilir. **Çıkış yap** yerel kayıtları korur ve hesabın paylaşımını sürdürür.

Uygulama açıkken yaklaşık 30 saniyede bir ve **Şimdi eşitle** ile güncelleme yapılır. Web sekmesi arka plandayken dönemsel sorgular durur. Bağlantı geri geldiğinde yerel değişiklikler gönderilir. Aynı halka kimliğindeki alanlar ve günler ayrı ayrı, en büyük işlem sayacı ve eşitlikte yazıcı kimliği ile birleşir. Aynı kimliğe sahip bağımsız hedefler çakışabilir. Birleştirmeden önce yedek al. Bildirimler ve aktif halka cihazda kalır.

## Ayarlar ve temalar

Web veya iPhone PWA üzerinde **Ayarlar → Görünüm** bölümünde Sade, Tatlı, Doğa, Atölye ve Gece koleksiyonlarından bir tema seç. 30 tema arasında geçiş yapabilirsin. Oturum açıksa tercih hesaba kaydolur. Çevrimdışı seçimler bağlantı geri geldiğinde eşitlenir. **Hesap ve eşitleme** bölümünden oturum açabilir, davet oluşturabilir ve eşleşmeni yönetebilirsin.

### Sunucuyu başlatma

Node.js 22.9 veya üstüyle proje kökünde yerel test için çalıştır.

```sh
npm ci
npm test
TURSO_DATABASE_URL=file:./zincir.sqlite npm start
```

Tarayıcıda http://127.0.0.1:3000 adresini aç. Yerel dosya yerine Turso bağlantısını kullanmak için proje kökündeki Git dışı `.env` ayarlarıyla doğrudan `npm start` çalıştır. `npm run test:turso` canlı veritabanında iki deneme hesabı oluşturur, eşleştirmeyi sınar ve deneme kayıtlarını temizler.

Canlı kullanımda sunucu ortamına `TURSO_DATABASE_URL` (libsql adresi) ve `TURSO_AUTH_TOKEN` (yazma yetkili veritabanı anahtarı) tanımla. `npm start` ilk açılışta `zk_users` ve `zk_state` tablolarını oluşturur. `HOST` ve `PORT` varsayılan olarak 127.0.0.1 ve 3000. Sunucuyu HTTPS üzerinden yayınla. Yerel HTML dosyası yalnızca cihazda takip sağlar.

Turso anahtarını yalnızca sunucuda tut. Şifreler rastgele tuz ve scrypt ile özetlenir. Oturum 30 gün geçerlidir. E-posta doğrulaması ve unutulan şifreyi yenileme henüz yoktur. Kısa şifreler kabul edilir. Benzersiz ve uzun bir şifre seç. Ortak cihazlarda yerel kayıtların oturum kapatılınca da kaldığını unutma.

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

Her hedefin adı, türü, başlangıç tarihi, tamamlanan günler, tema ve animasyon tercihi tarayıcının `localStorage` alanına `zinciri-kirma.v2` anahtarıyla JSON olarak yazılır. İlk açılışta eski `zinciri-kirma.v1` kayıtları haftalık türdeki ilk halkaya aktarılır. Eski kayıt silinmez. 2027 öncesi kayıtlar seriye dahil edilmez. İşaretlenmeyen günler 1 Ocak 2027’den itibaren kırmızı gösterilir. Eşitlemeyi açmadığınız sürece kayıtlar bu tarayıcıda kalır. Site verilerini silmek yerel kayıtları ve varsa oturum bilgisini siler.

## Vercel yayını

Node.js tabanlı `api/sync.mjs` işlevi ve yerel sunucu aynı `sync.mjs` modülünü kullanır. `npm run build` web dosyalarını `dist/` dizinine kopyalar ve içeriğe göre çevrimdışı önbellek sürümü üretir. Vercel projesinde Production ortamında `TURSO_DATABASE_URL` ve `TURSO_AUTH_TOKEN` gizli değişkenlerini tanımla. `npm test` ve `npm run build` sonrasında `vercel deploy --prod` ile yayınla. Bu kurulumda GitHub’a yapılan push otomatik yayın oluşturmaz.

## Tasarım

Haftalık halkalar ve sonsuzluk biçimi Barış Özcan'ın *Zinciri Kırma 2027* takviminden uyarlandı. DM Sans yazı tipi yerel olarak sunulur. SIL Open Font License metni `fonts/LICENSE` dosyasındadır.
