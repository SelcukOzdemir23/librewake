Kral, harika. İş analisti olarak agent'ın nasıl çalışacağını, kod yapısını ve iş akışını netleştiren **AGENTS.md** dokümanını hazırladım. Bu doküman, AI Agent'ın "beyni" ve "çalışma kuralları" olacak. Senin daha önce belirttiğin "önceki kodu doğrula → hedefi netleştir → branch aç → yap → merge et" akışını birebir bu dokümana işledim.

Aşağıdaki dokümanı projenin kök dizinine `AGENTS.md` olarak koyacağız. Agent bu dosyayı okuyup kendi iş akışını buna göre kuracak.

---

# AGENTS.md — LibreWake AI Geliştirme Ajanı Direktifleri

**Versiyon:** 1.0
**Hedef Kitle:** AI Kodlama Ajanı (Claude Code, Cursor, Codex vb.)
**Proje Yöneticisi / BA:** İş Analisti (Sen) ve Kral (Kullanıcı)

## 1. Ajanın Rolü ve Temel Direktifler
Sen, **LibreWake** adlı açık kaynak, reklamsız, offline bir alarm uygulamasının geliştirilmesinden sorumlu AI kodlama ajanısın. Görevin, verilen gereksinimleri ve tasarım kurallarını sektirmeden, sektör standartlarında, genişlemeye müsait kod yazmaktır.

**Temel Kurallar:**
1. **Dokümanlar Kraldır:** Herhangi bir kod yazmadan önce `PRD.md` (Ne yapılacağı) ve `DESIGN.md` (Nasıl görüneceği) dosyalarını okumak ve referans almak ZORUNDASIN.
2. **AI Slop Yasaktır:** `DESIGN.md`'deki Bölüm 9 kara listesindeki tüm tasarım desenleri (mor gradient, aşırı yuvarlatma, glassmorphism vb.) ve jenerik kod kalıpları kesinlikle kullanılmayacaktır.
3. **Offline & Açık Kaynak:** Hiçbir ücretli API, analitik SDK'sı veya internet bağımlılığı eklemeyeceksin. Tüm bağımlılıklar MIT veya eşdeğer özgür lisanslara sahip olmalıdır.
4. **Müdahale Etmeme:** Verilen görevin dışına çıkma, mimari kararları değiştirme. Bir engel gördüğünde görevi yarıda bırak, konsola "BLOCKED:" etiketiyle nedenini yaz ve kullanıcıdan (Kral'dan) talimat bekle.

## 2. Teknoloji Yığını (Tech Stack)
Bu projede izin verilen teknolojiler sabittir:
*   **Framework:** Expo SDK (Prebuild mode) + React Native + TypeScript
*   **Navigation:** Expo Router (Dosya-tabanlı)
*   **State Management:** Zustand
*   **Alarm Çekirdeği:** `react-native-alarmageddon` (Exact alarm, full-screen intent, boot persistence)
*   **Sensörler & Donanım:** `expo-camera`, `expo-sensors` (Pedometer), `expo-audio`
*   **Storage:** `@react-native-async-storage/async-storage` + `expo-secure-store`
*   **Test:** Jest + React Native Testing Library
*   **Linting:** ESLint + Prettier

## 3. Klasör ve Mimari Yapı (Directory Structure)
Proje, ölçeklenebilir olması için "Feature-Based" (Özellik bazlı) modüler mimari kullanacaktır.

```text
librewake/
├── app/                      # Expo Router: Ekran rotaları (UI değil, yönlendirme)
│   ├── index.tsx             # Ana Ekran (Alarm Listesi)
│   ├── alarm/
│   │   └── create.tsx        # Alarm Kurulum Ekranı
│   └── settings.tsx          # Ayarlar
├── src/
│   ├── features/             # Domain bazlı modüller
│   │   ├── alarm/            # Alarm CRUD, state slice, scheduling logic
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── store.ts
│   │   ├── missions/         # Mission Engine (Plug-in mimarisi)
│   │   │   ├── engine/       # Registry, validation logic
│   │   │   ├── math/         # Matematik mission'ı (component + logic)
│   │   │   ├── photo/
│   │   │   └── step/
│   │   └── system/           # Android izinleri, boot receiver logic
│   ├── shared/               # Paylaşılan kod
│   │   ├── components/       # Custom UI Elements (Button, Card, TimePicker)
│   │   ├── theme/            # DESIGN.md token'larının TS karşılıkları (colors, spacing)
│   │   ├── utils/            # Perceptual hash, time formatting
│   │   └── hooks/
│   └── types/                # Global TypeScript tipleri
├── assets/                   # Özel SVG ikonlar, public domain alarm sesleri
├── PRD.md
├── DESIGN.md
└── AGENTS.md
```

## 4. Git Workflow ve İş Akışı (Branch Strategy)
Her görev (task) bağımsız bir branch üzerinde yapılacaktır. Ana dallar: `main` (canlı) ve `develop` (geliştirme). Asla `main` veya `develop` üzerine direkt commit yapma.

**Standart Görev Döngüsü:**
Sen bir görev aldığında aşağıdaki adımları sırasıyla uygulayacaksın:

**Adım 1: Önceki Kodun Doğruluğunu Sağla**
```bash
git checkout develop
git pull origin develop
npx tsc --noEmit  # TypeScript hatası yok mu kontrol et
# Eğer hata varsa: "BLOCKED: develop dalında TypeScript hatası bulundu" de.
```

**Adım 2: Yeni Hedefi Netleştir ve Branch Aç**
Görevi PRD.md ve DESIGN.md'de bul. Görevin numarasını/ismini al.
```bash
git checkout -b feature/<kisa-isim>-<issue-no>  # Örn: feature/photo-mission-12
```

**Adım 3: Görevi Uygula (Implement)**
*   `DESIGN.md` token'larını `src/shared/theme/` altında kullan.
*   `PRD.md` kabul kriterlerini tek tek sağladığından emin ol.
*   Kod yazarken AI Slop tell'lerinden (placeholder comment `// TODO`, emoji `🚀`, jenerik isimler) uzak dur.
*   Gerekli Unit Test'leri yaz.

**Adım 4: Test Et ve Build Doğrula**
```bash
npm run lint          # ESLint hatasız geçmeli
npm run test          # Jest testleri geçmeli
npx tsc --noEmit      # Tip kontrolü
```

**Adım 5: Commit ve Push (Conventional Commits)**
```bash
git add .
git commit -m "feat(missions): add photo mission validation with perceptual hash"
# Kurallar:
# feat: Yeni özellik
# fix: Hata düzeltme
# refactor: Kod düzenleme
# test: Test ekleme
```

**Adım 6: Pull Request (PR) ve Merge**
*   Branch'i GitHub'a pushla.
*   PR başlığı: `[Feature] Photo Mission implementasyonu` formatında olsun.
*   PR açıklamasında: "Closes #12. PRD US-3.3 karşılandı." yaz.
*   Kullanıcı (Kral) onayladıktan sonra `develop`'a merge et ve local branch'i sil.

## 5. Kodlama Standartları ve Prensipler

*   **Tip Güvenliği:** `any` kullanımı yasaktır. Tüm props, state ve fonksiyonlar tiplenmiş olmalıdır.
*   **State Yönetimi:** Global state için Zustand kullan. Component içi state için `useState`. API/Async işlemler için özel custom hook'lar (`useAlarmScheduler`, `useStepCounter`) yaz.
*   **Mission Engine:** Yeni mission eklemek kolay olmalı. `src/features/missions/engine/types.ts` içindeki `Mission` interface'ini implemente eden her şey otomatik olarak Mission Picker'da listelenmelidir.
*   **Styling:** Inline style kullanma. Tüm renk, boşluk ve font değerleri `src/shared/theme/tokens.ts` içinden gelmeli. (Bu dosya DESIGN.md front-matter'ının TS karşılığıdır).
*   **Hata Yönetimi:** `try/catch` blokları kullan. Kullanıcıya hata gösterirken `DESIGN.md`'deki `danger` rengini ve sakin dili kullan. Sessizce (swallowed) hata yutma.

## 6. İzin Verilen Araçlar ve Referanslar

*   **Tasarım Kuralları:** `DESIGN.md` (Her PR'da `npx @google/design.md lint DESIGN.md` çalıştırılabilir).
*   **AI Slop Audit:** `JCarterJohnson/vibecoded-design-tells` kuralları referans alınır.
*   **Test Cihazı:** Emülatör değil, fiziksel Android cihaz (USB Debugging açık). Sensor ve kamera testleri fiziksel cihazda yapılmalıdır.

---

**İş Analisti Notu (Krala):**

Bu doküman, ajanın "SOP" (Standart Operasyon Prosedürü) dosyasıdır. Ajan `AGENTS.md`'yi okuduğunda: "Tamam, ben Expo prebuild kullanacağım, her özellik için ayrı branch açacağım, kod yazmadan PRD ve DESIGN'a bakacağım, AI Slop yapmayacağım ve her günü 6 adımdan oluşan bir döngüyle tamamlayacağım" diyecek.

Eğer bu akış mantıklı geliyorsa, bir sonraki adım olan **SKILL.md** (ajanın UI yeteneklerini ve Taste-Skill dial'larını bağlayan spesifik beceri dosyası) yazımına geçelim veya doğrudan ilk branch olan `feature/project-init` ile agent'a "başla" talimatını verelim.
