# Kurulum

Site şu an deneme modunda çalışır. Denemek için `index.html` dosyasına çift tıkla.
İkinizin birlikte kullanabilmesi için aşağıdaki üç adımı bir kere yapman yeterli.

## 1. Firebase: mesajların saklandığı yer (ücretsiz, kart istemez)

1. https://console.firebase.google.com adresine Google hesabınla gir ve yeni bir proje oluştur. Google Analytics gerekmez.
2. **Authentication** bölümünü aç, giriş yöntemlerinden **Email/Password** seçeneğini etkinleştir.
3. Aynı bölümün **Users** sekmesinde **Add user** ile iki kullanıcı ekle: sen ve partnerin. Uzun, tahmin edilmesi zor şifreler seç.
4. **Firestore Database** bölümünü aç ve veritabanı oluştur. Konum olarak Avrupa'dan birini seç. **Production mode** ile başlat, test mode seçme.
5. Firestore'un **Rules** sekmesini aç. Oradaki her şeyi sil, bu klasördeki `firestore.rules` dosyasının içeriğini yapıştır. İki örnek e-postayı kendi e-postalarınızla değiştir (küçük harfle) ve **Publish**'e bas.
6. **Project settings** (dişli simgesi) sayfasında **Your apps** altından bir **Web app** (`</>`) ekle. Çıkan `apiKey`, `authDomain`, `projectId` ve `appId` değerlerini `config.js` dosyasına, tırnakların içine yapıştır.

`config.js` içindeki Firebase bilgilerinin herkese açık olması normaldir. İçeriği koruyan şey 5. adımdaki kurallardır, o adımı atlama.
Gemini anahtarını ise hiçbir dosyaya yazma, sadece sitedeki Ayarlar'a gir.

## 2. GitHub: sitenin yayınlandığı yer

1. https://github.com adresinde hesap aç ya da giriş yap. Sağ üstteki **+** simgesinden **New repository** seç.
2. Bir ad yaz (örneğin `iki-kalem`), **Public** seç ve oluştur. Ücretsiz hesapta Pages için depo herkese açık olmalı. Mesajlarınız depoda durmaz.
3. **uploading an existing file** bağlantısına bas. Bu klasörün **içindeki her şeyi** (`mekan` ve `yazi` klasörleriyle birlikte) seçip sürükle ve **Commit changes** de.
4. **Settings > Pages** sayfasında kaynak olarak **Deploy from a branch**, dal olarak **main** ve **/ (root)** seçip kaydet.
5. Bir iki dakika sonra site `https://KULLANICIADIN.github.io/iki-kalem/` adresinde açılır. Adresi partnerine gönder.

## 3. Yapay zekâ: NPC'ler ve kitap

**NPC'ler:** Karakterler sayfasında **Yeni NPC** ile yan karakter tasarla. Adı geçince, kendi karar verince ya da sen çağırınca konuşur. Gemini anahtarı gerekir. İkinizden birinde anahtar varsa ve sitesi açıksa, diğerinin mesajına da cevap verir.

**Kitap** için iki yol var:

- **Sitenin içinden:** https://aistudio.google.com adresinden ücretsiz bir Gemini API anahtarı al, sitede **Ayarlar**'a yapıştır. Anahtar sadece senin tarayıcında saklanır. Partnerin de bölüm yazdıracaksa kendi anahtarını girer.
- **Anahtarsız:** Kitap sayfasında **Kendi yapay zekâmla yazdır**'a bas, metni kopyalayıp Claude, ChatGPT veya Gemini'ye gönder, cevabı siteye yapıştır.

Ücretsiz Gemini kullanımında Google, gönderilen metinleri ürünlerini geliştirmek için kullanabilir.

## Sorun olursa

- **"Firebase izin vermedi":** Rules sekmesindeki e-postalar giriş yaptığınız e-postalarla aynı mı, Publish'e bastın mı?
- **Hâlâ deneme modu yazıyor:** `config.js` içindeki alanlar boş ya da dosya GitHub'a yüklenmemiş. Sayfayı Ctrl+F5 ile yenile.
- **Mekân resimleri görünmüyor:** `mekan` klasörü yüklenmemiştir. Bilgisayardan Chrome veya Edge ile, klasörü sürükleyerek tekrar yükle.
- **Sitenin adını değiştirmek:** `config.js` içindeki `siteAdi`.

## Yazı tipleri

`yazi` klasöründeki Jacquard 24, Jersey 15 ve Alegreya, SIL Open Font License ile dağıtılan ücretsiz yazı tipleridir.
