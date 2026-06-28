Kral, merhaba. İş analisti şapkamı taktım. Geliştirme ortamı, teknoloji yığını (Expo Prebuild + `react-native-alarmageddon`) ve test stratejisi (fiziksel cihaz + USB debug) konusundaki kararlarımızı reqs'lere entegre ettim.

Aşağıda, AI kodlama agent'ının doğrudan referans alacağı, sektör standartlarında, aşırı detaylı bir Ürün Gereksinim Dokümanı (PRD) var. Bu doküman "ne yapılacak" ve "kabul kriterleri neler" sorularını cevaplıyor; "nasıl kodlanacak" sorusuna girmiyor.

---

# Ürün Gereksinim Dokümanı (PRD)
**Proje Adı:** LibreWake (Geçici Kod Adı)
**Doküman Versiyonu:** 1.0
**Durum:** Taslak (Onay Bekliyor)
**Tarih:** 24 Mayıs 2024

## 1. Yönetici Özeti
LibreWake, mevcut piyasadaki alarm uygulamalarının (özellikle Alarmy'nin) sunduğu "görev tabanlı uyanma" konseptini, **reklamsız, tamamen ücretsiz, açık kaynak ve %100 offline** bir yaklaşımla yeniden tasarlayan bir mobil uygulamadır. Projenin temel amacı, kullanıcıların sabah uyanma zorluklarını çözerken, kullanıcı verisini toplamayan ve premium duvarları olmayan sade bir deneyim sunmaktır.

Uygulama, React Native ve Expo (Prebuild/Development Build) mimarisi ile geliştirilecektir.

## 2. Hedefler ve Hedef Dışı (Kapsam Dışı)
### 2.1 Hedefler (MVP)
*   Kullanıcıların belirli saatlerde çalan alarmlar kurabilmesi.
*   Alarmın kapatılabilmesi için zorunlu "görevlerin" (Mission) tamamlanması.
*   "Yarım uyanık halledip geri yatma" sorununu çözmek için akıllı görev doğrulama katmanı.
*   Üç temel görev tipinin implementasyonu: Fotoğraf, Adım Sayma, Matematik.
*   Cihaz yeniden başlatılsa bile alarmların kaybolmaması (Boot Persistence).
*   Android 14+ sürümlerinde çalışacak kesin zamanlı alarm (Exact Alarm) tetikleme.

### 2.2 Hedef Dışı (V2 ve Sonrası)
*   Bulut senkronizasyonu veya kullanıcı hesapları.
*   Uyku takibi (Sleep tracking) veya horlama kaydı.
*   QR/Barkod tarama görevi (V2'de Fotoğraf görevi altyapısı üzerine eklenebilir).
*   Müzik streaming servisleri (Spotify vb.) entegrasyonu.
*   iOS platformu desteği (MVP sadece Android cihazlarda test edilecektir, mimari iOS'e uygun olsa da test ortamı Android fiziksel cihaz olacaktır).

## 3. Kullanıcı Personaları
1.  **Reklam ve Premium Düşmanı Kullanıcı:** Alarmy benzeri uygulamaların reklam yoğunluğundan ve temel özellikleri paraya bağlamasından rahatsızdır. Temiz, ücretsiz ve açık kaynak bir araç ister.
2.  **Ağır Uyuyan Kullanıcı:** Standart alarmları duyduğunda kapatıp geri uykuya dalar. Fiziksel veya bilişsel efor gerektiren görevlerle tamamen uyanmasını sağlayacak bir mekanizmaya ihtiyaç duyar.

## 4. Fonksiyonel Gereksinimler (User Stories & Kabul Kriterleri)

### 4.1 Alarm Yönetimi (CRUD İşlemleri)
**US-1.1: Yeni Alarm Oluşturma**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, yeni bir alarm kurabilmek istiyorum, böylece istediğim saatte uyanabilirim.
*   *Kabul Kriterleri:*
    *   Kullanıcı ana ekrandan "Yeni Alarm" butonuna tıklayabilmeli.
    *   Saat ve dakika seçilebilmeli (Zaman seçici aracı ile).
    *   Alarm etiketi girilebilmeli (Opsiyonel).
    *   Tekrar günleri seçilebilmeli (Pzt-Cum, Her gün, Hafta sonu vb.).
    *   Alarm kaydedildiğinde ana ekranda listelenmeli ve aktif durumda olmalı.

**US-1.2: Alarm Düzenleme ve Silme**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, kurduğum alarmı düzenleyebilmeli veya silebilmeliyim.
*   *Kabul Kriterleri:*
    *   Listeden bir alarm seçilip "Düzenle" moduna geçilebilmeli.
    *   Alarm listeden kaydırılarak veya sil butonu ile kalıcı olarak silinebilmeli.

**US-1.3: Alarm Aktif/Pasif Durumu**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, alarmımı silmeden geçici olarak kapatabilmeliyim (Toggle).
*   *Kabul Kriterleri:*
    *   Listedeki her alarmın bir Switch (aç/kapa) bileşeni olmalı.
    *   Pasif olan alarmlar tetiklenmemeli.

### 4.2 Alarm Tetikleme ve Bildirim Sistemi
**US-2.1: Arka Planda ve Uygulama Kapalıyken Tetikleme**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, uygulamam kapalı olsa bile alarmım tam saatinde çalmaya devam etmeli.
*   *Kabul Kriterleri:*
    *   Uygulama sonlandırılmış (killed) olsa bile alarm tetiklenmeli.
    *   Alarm, Android'in `setExactAndAllowWhileIdle` mekanizması ile çalışmalı.
    *   Alarm çaldığında "Full-Screen Intent" ile ekran kilitliyse bile doğrudan alarm kapatma ekranı açılmalı.
    *   Alarm sesi cihazın medya/ses seviyesinden bağımsız olarak maksimum seviyede çalmalı.

**US-2.2: Android 14 İzin Yönetimi**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, Android 14 cihazımda alarmın tam saatinde çalabilmesi için gerekli izinleri uygulama içinden yönetebilmeliyim.
*   *Kabul Kriterleri:*
    *   Uygulama ilk açıldığında veya ilk alarm kurulduğunda `SCHEDULE_EXACT_ALARM` izni için kullanıcıya bilgilendirici bir modal ve yönlendirme sunulmalı.
    *   İzin verilmezse, alarmın tam saatte değil, OS'in tahmini gecikmeleriyle çalacağı konusunda uyarı gösterilmeli.

**US-2.3: Cihaz Yeniden Başlatma (Boot Persistence)**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, telefonum yeniden başlasa bile alarmlarımın ayarları korunmalı ve tekrar planlanmalı.
*   *Kabul Kriterleri:*
    *   Cihaz "BOOT_COMPLETED" sinyali aldığında, uygulama pasif değilse tüm aktif alarmlar tekrar zamanlanmalı.

### 4.3 Görev Motoru (Mission Engine) - Çekirdek Özgünlük
Görev motoru, alarmın çalmasını durdurmak için kullanıcının yerine getirmesi gereken zorunlu adımlardır. **Kritik Özgünlük Kuralı:** Alarmy'deki "görevi yarım uyanık halledip yatağa geri dönme" sorununu çözmek için, görevler monotondan ziyade etkileşimli ve doğrulama tabanlı olmalıdır.

**US-3.1: Görev Seçimi**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, alarmımı kapatmak için hangi görevi yapacağımı önceden seçebilmeliyim.
*   *Kabul Kriterleri:*
    *   Alarm oluşturma ekranında kullanıcı bir görev tipi seçebilmeli: Hiçbiri (Sadece Buton), Matematik, Fotoğraf, Adım.
    *   "Hiçbiri" seçilirse, klasik "Kaydırarak Kapat" veya "Tıklayarak Kapat" devreye girmeli.

**US-3.2: Matematik Görevi**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, uyanabilmek için birkaç matematik sorusu çözmek istiyorum.
*   *Kabul Kriterleri:*
    *   Kullanıcı sırasıyla 3 adet matematik sorusu görmeli.
    *   Sorular rastgele üretilmeli (Toplama, çıkarma, çarpma, bölme).
    *   Zorluk seviyesi alarm kurulumunda seçilebilmeli (Kolay, Orta, Zor).
    *   Tüm sorular doğru cevaplanmadan alarm durmamalı.
    *   Yanlış cevap verildiğinde yeni bir soru gelmeli.

**US-3.3: Fotoğraf Görevi (Kanıt Tabanlı Doğrulama)**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, uyanmak için önceden belirlediğim bir nesnenin (örn: lavabo) fotoğrafını çekmek istiyorum, böylece yataktan çıkmak zorunda kalayım.
*   *Kabul Kriterleri:*
    *   Kullanıcı alarmı kurarken hedef fotoğrafı çekmeli/kaydetmeli.
    *   Alarm çaldığında kamera açılmalı.
    *   Çekilen fotoğraf, hedef fotoğraf ile karşılaştırılmalı. (Algoritma: Basit algısal hash - perceptual hash karşılaştırması. Benzerlik skoru %70+ olmalı).
    *   Eşleşme sağlanamazsa, "Tekrar Dene" mesajı gösterilmeli ve alarm çalmaya devam etmeli.
    *   Kameraya erişilemezse (donanımsal hata) acil durum kapatma (bkz. US-3.6) devreye girmeli.

**US-3.4: Adım Sayma Görevi**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, uyanmak için cihazı sallamak yerine gerçekten birkaç adım atmak istiyorum, böylece kan dolaşımım hızlanıp uyanabileyim.
*   *Kabul Kriterleri:*
    *   Alarm kurulumunda hedef adım sayısı belirlenmeli (Örn: minimum 20 adım).
    *   Alarm çaldığında ekranda canlı bir adım sayacı başlamalı.
    *   Pedometer sensörü canlı olarak adımları saymalı (Sadece alarm çalma süresince).
    *   Hedef adım sayısına ulaşıldığında alarm otomatik durmalı.
    *   Adım algılama hassasiyeti düşükse (sensör verisi yoksa), kullanıcı uyarılmalı.

**US-3.5: Anti-Half-Awake Mekanizması (Uyanıklık Doğrulaması)**
*   *Kullanıcı Hikayesi:* Sistem olarak, kullanıcının görevi tamamladıktan hemen sonra tekrar uyumasını engellemek istiyorum.
*   *Kabul Kriterleri:*
    *   Görev tamamlandıktan sonra alarm sesi kapanmalı ama uygulama ekranı 15 saniye daha açık kalmalı.
    *   Bu 15 saniye boyunca ekranda "Uyanık mısın?" yazmalı.
    *   15. saniyenin sonunda ekran kapanmalı ve normal ana ekrana dönülmeli.
    *   *Not:* MVP'de bu bir bekleme ekranıdır, V2'de ekranı kapatma girişimi algılanırsa alarmı tekrar başlatacak bir yapıya evrilecektir.

**US-3.6: Acil Durum Kapatma (Emergency Override)**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, gerçekten acil bir durumda (örn: hasta oldum, toplantıya geç kaldım) görev yapmadan alarmı kapatabilmeliyim.
*   *Kabul Kriterleri:*
    *   Alarm çalma ekranında küçük bir "Acil Durum" linki olmalı.
    *   Tıklandığında kullanıcıdan 4 haneli bir PIN istenmeli (Uygulama ayarlarından belirlenir).
    *   PIN doğruysa alarm görev atlanarak kapatılmalı.
    *   Bu özellik günde sadece 1 kez kullanılabilmeli (kötüye kullanımı engellemek için).

### 4.4 Ayarlar ve Tercihler
**US-4.1: Ses Seçimi**
*   *Kullanıcı Hikayesi:* Bir kullanıcı olarak, alarm sesini cihazımda bulunan yerel ses dosyalarından seçebilmeliyim.
*   *Kabul Kriterleri:*
    *   Uygulama içinde 3-4 adet açık kaynak/özgür (public domain) varsayılan alarm sesi bulunmalı.
    *   Kullanıcı, cihazının yerel depolamasından kendi müzik/ses dosyasını seçebilmeli.

**US-4.2: Acil Durum PIN'i Ayarlama**
*   *Kabul Kriterleri:* Ayarlar ekranından kullanıcı 4 haneli PIN belirleyebilmeli ve değiştirebilmeli. PIN güvenli storage'da (expo-secure-store) saklanmalı.

## 5. Fonksiyonel Olmayan Gereksinimler (NFRs)

*   **Performans:** Alarm tetikleme gecikmesi (hedef saat ile gerçek çalma anı arasındaki fark) 1 saniyeden az olmalıdır.
*   **Gizlilik (Privacy):**
    *   Uygulama internete bağlanmamalı (E2E testlerinde ağ trafiği sıfır olmalı).
    *   Hiçbir analitik (Firebase, Google Analytics vb.) ve çökme raporu (Crashlytics) aracı entegre edilmemeli.
    *   Hiçbir reklam SDK'sı bulunmamalı.
*   **Güvenilirlik:** Cihazın bataryası optimize modunda olsa bile alarm tetiklenmeli.
*   **Erişilebilirlik:** Alarm çalma ekranındaki butonlar ve metinler yüksek kontrastlı ve büyük punto olmalı (gece yarısı uykulu gözler için).
*   **Mimari:** Kod yapısı modüler olmalı. "Mission Engine" bir plugin/registry mimarisine sahip olmalı ki gelecekte yeni görevler (QR, Hafıza oyunu vb.) kolayca eklenebilsin.

## 6. Teknik Kısıtlar ve Varsayımlar (BA Notu)
*   **Test Ortamı:** Donanımsal gereksinimler (Kamera, Pedometer sensörü, Background task killing) nedeniyle testler **fiziksel bir Android cihaz** üzerinden USB hata ayıklama (USB Debugging) modu ile yapılacaktır. Emülatörler sensör verilerini ve arka plan işlemlerini doğru simüle edemediği için QA sürecinde kullanılmayacaktır.
*   **Native Modül:** Alarm tetikleme işlemleri `react-native-alarmageddon` kütüphanesi (veya Expo prebuild ile uyumlu eşdeğeri) üzerinden yönetilecektir.

## 7. Kabul Testi Senaryoları (Örnekler)
1.  **Senaryo 1:** Kullanıcı 07:00'a Matematik görevli alarm kurar. Telefonu kapatır (uygulamayı swipe ile kapatır). Saat 07:00 olduğunda ekran açılır, alarm sesi gelir, 3 matematik sorusu çözülmeden ses kısılmaz.
2.  **Senaryo 2:** Kullanıcı "Fotoğraf" görevini seçer ve lavabo fotoğrafını çeker. Alarm çaldığında tavanı çektiğinde alarm kapanmaz, lavaboyu çektiğinde kapanır.
3.  **Senaryo 3:** Kullanıcı "Adım" görevini 25 adım olarak belirler. Alarm çaldığında telefonu sallamak adım sayısını artırmaz, yürümek artırır. 25. adımda alarm kesilir.
4.  **Senaryo 4:** Cihaz kapanıp tekrar açılır. Kullanıcı uygulamayı açtığında alarmları kaybolmamış, planlanmış halde bekliyor olur.

---
**İş Analisti Notu (Krala):**
Bu PRD, geliştirme agent'ına "ne" yapması gerektiğini net bir şekilde söylemektedir. "Nasıl" sorusunun (Mimari, State Management, Folder Structure) AGENTS.md dokümanında, "Görünüm" sorusunun ise DESIGN.md dokümanında ele alınması gerekmektedir.

<!-- Eğer bu dokümandaki user story'leri ve kabul kriterlerini onaylıyorsan, bir sonraki adım olan **DESIGN.md** (AI Slop'tan kaçınma kuralları ve UI referansları) aşamasına geçelim. -->
