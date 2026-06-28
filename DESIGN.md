Kral, beş repoyu inceledim. Üçü bize doğrudan araç sağlıyor, ikisi ilham ve kural seti veriyor. Önce kısaca ne öğrendiğimizi özetleyeyim, sonra DESIGN.md'yi yazacağım.

**Repo değerlendirmesi:**
- **google-labs-code/design.md** — Format spesifikasyonu: YAML front-matter (machine-readable token'lar) + Markdown gövde (rationale). Ajanın kalıcı, yapılandırılmış bir tasarım sistemi anlaması için tasarlanmış. CLI ile lint + WCAG kontrast kontrolü yapıyor.【turn0search10】【turn3fetch1】
- **Leonxlnx/taste-skill** — Anti-Slop frontend framework. Üç dial: DESIGN_VARIANCE / MOTION_INTENSITY / VISUAL_DENSITY. Em-dash yasağı, GSAP iskeletleri, minimalist-ui varyantı (Notion/Linear vibes).【turn3fetch2】【turn6search5】
- **JCarterJohnson/vibecoded-design-tells** — 3.2M post, 47 subreddit taranmış, ranked tell listesi. Başlıca tell'ler: shadcn/Tailwind default'ları, AI-mor gradient, gradient hero text, neon glow, emoji-as-icon, centered-hero + 3 kart layout. Ayrıca "cream + serif + sage" zarif default'unun da bir başka default olduğunu uyarıyor.【turn3fetch0】【turn4fetch0】
- **Chainlift/liftkit** — Design-to-production component framework. Spacing sistemi ilişkisel token'lar kullanıyor ("title2/sm" = title2'ye göre küçük boşluk). Auto light/dark, kontrast garantisi, tree-shake CSS.【turn0search0】【turn5search11】
- **wundercorp/awesome-components** — 6000+ UI component prompt dizini, referans/screenshot ile. Bizim ekranlarımız için component referansı olarak kullanılacak.【turn0search21】

Aşağıdaki DESIGN.md, google-labs-code/design.md formatını takip ediyor (YAML + prose), taste-skill'in dial mantığını içeriyor, liftkit'in ilişkisel spacing yaklaşımını token'lara yediriyor, vibecoded-design-tells'in doğrulanmış tell listesini "Yapma" kısmına koyuyor. Ajanın doğrudan okuyup uygulayacağı şekilde yazıldı.

---

# DESIGN.md — LibreWake

```
---
version: alpha
name: LibreWake
description: Karanlık öncelikli editöryel minimalizm; sakin ama otoriter bir alarm uygulaması
colors:
  ink: "#131316"
  ink-soft: "#191920"
  surface: "#1C1C22"
  surface-elevated: "#25252D"
  text-primary: "#F2F0EC"
  text-secondary: "#9A9AA3"
  text-muted: "#5E5E68"
  accent: "#E8A33D"
  accent-pressed: "#C9872E"
  accent-soft: "#3A2E1A"
  danger: "#D9534F"
  success: "#5FB878"
  border: "#2E2E36"
  border-strong: "#3C3C46"
  scrim: "#000000CC"
typography:
  clock-display:
    fontFamily: Space Grotesk
    fontSize: 96px
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: -0.03em
    fontFeature: "tnum"
  h1:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  h2:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  label-caps:
    fontFamily: Space Grotesk
    fontSize: 12px
    fontWeight: 600
    letterSpacing: 0.08em
  mono-step:
    fontFamily: Space Grotesk
    fontSize: 64px
    fontWeight: 700
    fontFeature: "tnum"
rounded:
  none: 0px
  sm: 6px
  md: 10px
  lg: 16px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
---
```

## 1. Overview

**Tasarım dili:** Karanlık öncelikli editöryel minimalizm. LibreWake, gece yarısı uykulu gözlerle kullanılan bir araçtır; bu yüzden görsel dil **sakin, yüksek kontrastlı, tek bir sıcak vurgu renğiyle** kurulur. İlham: Linear'ın disiplinli yoğunluğu + bir broadsheet'in tipografik ciddiyeti — ama her ikisinin de "zarif default" tuzağına düşmeden.

**Neden bu dil:** Alarm uygulamasının iki bağlamı var — (1) kurulum (gündüz, sakin, gezinilebilir), (2) çalma anı (gece/yorgun, yüksek uyarıcı). Editöryel minimalizm her ikisine de uyum sağlar: kurulum ekranlarında nefes alan hiyerarşi, çalma ekranında ise tek bir net görev odağı.

**Taste-skill dial ayarları:**【turn3fetch2】【turn6search5】
- `DESIGN_VARIANCE: 4` (düşük-orta — asimetrik değil, ama center-hero şablonundan kaçın)
- `MOTION_INTENSITY: 3` (düşük — sadece görev tamamlama ve ring geçişlerinde animasyon, dağınık mikro-interaksiyon yok)
- `VISUAL_DENSITY: 5` (orta — kurulum ekranları ferah, ring ekranı tek-odak)

Bu ayarlar ajanın SKILL.md'sine gömülecek; ajan her ekranda bu dial'lara göre hareket edecek.

## 2. Colors

Palet, AI-mor gradient tell'inden bilinçli kaçınarak kuruldu.【turn3fetch0】 Tek bir sıcak vurgu (accent) tüm interaktif öğeleri taşır; ikinci bir renk yok. Bu, "tasteful sage default" tuzağına da düşmüyor — vurgu rengi amber/altın tonunda, beklenmedik ama işlevsel.【turn4fetch0】

| Token | Hex | Kullanım |
|---|---|---|
| `ink` | #131316 | Ana arka plan (karanlık öncelikli) |
| `surface` | #1C1C22 | Kart arka planları, liste öğeleri |
| `surface-elevated` | #25252D | Modal, bottom sheet, ring ekranı paneli |
| `text-primary` | #F2F0EC | Ana metin, saat rakamları (sıcak off-white, saf beyaz değil) |
| `text-secondary` | #9A9AA3 | Etiketler, açıklamalar |
| `text-muted` | #5E5E68 | Placeholder, devre dışı |
| `accent` | #E8A33D | Alarm aktif toggle, CTA, ring odağı (sıcak amber) |
| `accent-pressed` | #C9872E | Basılı durum |
| `accent-soft` | #3A2E1A | Accent arka plan (seçili gün, vurgu konteyneri) |
| `danger` | #D9534F | Acil durum, silme |
| `success` | #5FB878 | Görev tamamlama onayı |
| `border` | #2E2E36 | İnce ayraçlar |
| `border-strong` | #3C3C46 | Odaklı input kenarı |
| `scrim` | #000000CC | Modal perdesi |

**Kontrast kuralları (WCAG AA zorunlu):**
- `text-primary` on `ink`: 15.2:1 ✓
- `text-secondary` on `ink`: 6.8:1 ✓
- `accent` on `ink`: 8.1:1 ✓
- `text-primary` on `accent`: kontrast yetersiz → accent üzeri metin için `ink` kullan.

Ajan, `npx @google/design.md lint DESIGN.md` ile her değişiklikte kontrast kontrolü yapacak.【turn3fetch1】

## 3. Typography

İki font ailesi, belirgin karakter. **Inter ailesi yasak** (en sık AI tell).【turn3fetch0】【turn4fetch0】

- **Space Grotesk** — Display, başlıklar, clock, etiketler. Geometrik ama karakterli; Inter'in jenerik nötrlüğünden kaçar.
- **Manrope** — Body metin. Hafif yuvarlak, okunaklı, yaygın olmayan.

**Tabular numerals zorunlu:** Saat rakamları ve adım sayacında `fontFeature: "tnum"` kullanılır. Bu "monospace hacker vibe" tell'i değildir — fonksiyoneldir: alarm saatleri sütun hizalanmalı, adım sayacı değişirken zıplamamalı.【turn4fetch0】 Ajan, bu kararı yorum yapmadan uygulamalı.

**Tipografik hiyerarşi:**
- Clock display (96px) → sadece ring ve ana ekran üst saati
- H1 (28px) → ekran başlıkları
- H2 (20px) → section başlıkları, mission adı
- Body md (16px) → ana metin
- Body sm (14px) → liste öğeleri, açıklama
- Label caps (12px) → section etiketleri, "TEKRAR", "GÖREV"

## 4. Layout & Spacing

**Spacing sistemi liftkit'in ilişkisel yaklaşımından esinlenir** ama basitleştirilmiştir.【turn5search11】 Mutluk bir 4px tabanlı scale:

`xs(4) → sm(8) → md(16) → lg(24) → xl(32) → 2xl(48) → 3xl(64)`

**Layout prensipleri:**
- **Centered-hero-plus-three-cards yasak** (top tell).【turn3fetch0】 Kurulum ekranları dikey stack + sticky bottom CTA kullanır.
- **Edge padding:** Ekran kenarlarından `lg (24px)` boşluk. Liste öğeleri tam genişlik.
- **Touch target minimum 48x48px** — alarm toggle, gün butonları, CTA.
- **Ring ekranı tam full-screen intent** — status bar gizli, sadece görev ve kapatma.

## 5. Elevation & Depth

Glassmorphism, neon glow, aurora — tamamı yasak (doğrulanmış tell'ler).【turn3fetch0】【turn4fetch0】 Derinlik sadece iki araçla:

- **Background tone shift:** `ink → surface → surface-elevated` (8px'lik ton farklarıyla katman)
- **Hairline border:** `border` (#2E2E36) 1px. Gölge yok.

İstisna: Ring ekranındaki accent glow, sadece `accent-soft` arka plan + `accent` 1px border — blur/radiation yok.

## 6. Shapes

| Token | Radius | Kullanım |
|---|---|---|
| `none` | 0px | — |
| `sm` | 6px | Input, küçük buton |
| `md` | 10px | Kart, liste öğesi, mission kart |
| `lg` | 16px | Modal, bottom sheet, CTA buton |
| `pill` | 999px | Toggle, gün chip, snooze |

**Aşırı yuvarlatma tell'inden kaçın:** Tüm köşeler `pill` olamaz. Kartlar `md`, CTA'lar `lg` — tutarlı bir hiyerarşi.

## 7. Motion

Taste-skill'in düşük MOTION_INTENSITY dial'ına uygun: **sadece iki geçiş animasyonu var.**【turn3fetch2】

1. **Ring ekranı giriş:** Accent arka plan 400ms ease-out fade-in. Görev içeriği 120ms gecikmeyle 300ms slide-up.
2. **Görev tamamlama:** `success` rengi 200ms crossfade, sonra 600ms'de ana ekrana geçiş.

**Yasak animasyonlar:** elastic/spring micro-interaction, parallax, magnetic hover, staggered reveal (taste-skill'in "bir iyi orkestre edilmiş animasyon" ilkesi).【turn4fetch0】

**Anti-half-awake bekleme ekranı** (PRD US-3.5): 15 sn geri sayım, sade pulsing dot (1s döngü, opacity 0.4↔1.0). Başka animasyon yok.

## 8. Components (Ekran Bazlı)

Aşağıdaki ekran akışı, agent'ın navigation ve state geçişlerini anlaması için:

```mermaid
flowchart LR
    A[Ana Ekran<br/>Alarm Listesi] -->|+ butonu| B[Yeni Alarm<br/>Kurulum]
    B -->|Kaydet| A
    B -->|Görev seç| C[Mission Picker<br/>Bottom Sheet]
    B -->|Ses seç| D[Sound Picker]
    E[Alarm Tetiklenir<br/>Full-Screen Intent] --> F{Mission tipi}
    F -->|Matematik| G[Math Mission<br/>3 soru]
    F -->|Fotoğraf| H[Photo Mission<br/>Kamera + referans]
    F -->|Adım| I[Step Mission<br/>Canlı sayaç]
    F -->|Yok| J[Slide-to-dismiss]
    G --> K[Anti-Half-Awake<br/>15sn bekleme]
    H --> K
    I --> K
    J --> K
    K -->|Süre dolar| A
    E -.->|Acil durum linki| L[Emergency PIN<br/>Modal]
    L -->|PIN doğru| A
    A -->|Ayarlar| M[Settings<br/>Sound + PIN]
```

### 8.1 Ana Ekran (Alarm Listesi)

**Layout:** Tek sütun. Üstte `label-caps` "ALARM" + `clock-display` (geçerli saat, küçük). Altında alarm listesi — her öğe tam genişlik `surface` kart, `md` radius.

**Alarm list item component:**
- Sol: `clock-display` (48px) alarm saati + altında `body-sm` etiket
- Sağ: `pill` toggle (`accent` aktif / `border` pasif)
- Kart altında: `text-muted` `body-sm` tekrar günleri + mission adı
- Basılı durum → `surface-elevated` + `border-strong`
- Sağa kaydır → `danger` arka plan + sil ikonu

**FAB:** Sağ alt sticky `accent` pill buton, "+" glyph (Lucide değil — custom SVG, 24px).

### 8.2 Yeni Alarm Kurulum Ekranı

**Layout:** Dikey stack, edge padding `lg`. Sticky bottom CTA "Kaydet" (`accent`, `lg` radius, tam genişlik, 56px yükseklik).

**Bölümler (her bölüm `label-caps` başlık + içerik):**
1. **SAAT** — Custom time picker: üç dikey scroll-wheel (saat : dakika), `surface-elevated` arka plan, seçili satır `accent` text. Material dial değil (o tell değil ama jenerik).【turn8search9】
2. **ETİKET** — `sm` radius input, `border` kenar, `text-muted` placeholder.
3. **TEKRAR** — 7 gün chip'i (P P Ç Ç P C C), `pill` radius. Seçili = `accent-soft` bg + `accent` text. Tek tek chip'ler arası `sm` boşluk.
4. **GÖREV** — Kart, tıklayınca bottom sheet açılır. Kart içinde: mission ikonu (custom SVG) + adı + `text-secondary` özet.
5. **SES** — Aynı kart pattern'i, tıklayınca sound picker.

**Yasak:** Form'u kart içinde kart (cardocalypse tell) yapma. Section'lar arası `xl` boşluk, başlık `label-caps`.

### 8.3 Mission Picker (Bottom Sheet)

**Layout:** `surface-elevated` arka plan, `lg` top radius, `scrim` perde. Üstte drag handle (40x4px, `border-strong`). Liste: Hiçbiri / Matematik / Fotoğraf / Adım.

Her seçenek: sol custom SVG ikon (32px, `text-secondary`) + `h2` adı + `body-sm` açıklama. Seçili = `accent-soft` bg + sol `accent` 4px border (NOT: 3-4px colored left border AI tell olarak işaretli【turn8search1】 — bu yüzden seçili durum için **sol border yerine `accent-soft` arka plan + `accent` 2px dış border** kullan).

### 8.4 Alarm Ring Ekranı (Full-Screen Intent)

**Layout:** Full screen, status bar gizli. `ink` arka plan. Üstte `clock-display` (96px) alarm saati + altında `h2` etiket.

**Orta: Mission bölgesi** — `surface-elevated` panel, `lg` radius, `xl` padding. İçerik mission'a göre değişir (alt başlıklara bak).

**Alt: Snooze butonu** — `border` outline pill, `body-sm` "Ertele". Acil durum linki: `text-muted` `body-sm`, altta ortalı, altı çizili.

### 8.5 Math Mission Ekranı

Ring ekranının mission bölgesinde:
- `label-caps` "SORU 1/3"
- `h1` (28px) matematik ifadesi: "47 + 18 = ?"
- `sm` radius input, sayısal klavye otomatik açılır
- Submit: `accent` buton "Kontrol Et"
- Yanlış cevap: input `danger` border + `body-sm` `danger` "Tekrar dene", input shake (200ms, 8px) — tek animasyon istisnası, pedagojik geri bildirim.

### 8.6 Photo Mission Ekranı

- Mission bölgesi yerine **tam ekran kamera viewfinder**. `ink` arka plan.
- Üstte küçük thumbnail: referans fotoğraf (`sm` radius, 64x64, `accent` 2px border).
- Altta `surface-elevated` panel: `label-caps` "HEDEFLE EŞLEŞTİR" + `body-sm` "%70+ benzerlik gerekli" + capture butonu (accent pill, 72px, custom camera SVG).
- Eşleşme başarısız: panel `danger` tint + `body-sm` "Tekrar dene", capture butonu pulse değil — sadece `accent-pressed` renk.

### 8.7 Step Mission Ekranı

- Mission bölgesi: ortada `mono-step` (64px) canlı adım sayacı "12 / 25"
- Altında `body-sm` `text-secondary` "Yürümeye devam et"
- Adım artışı: sayacı 100ms ease scale 1.0→1.05→1.0 (tek kabul edilebilir mikro-interaksiyon — ilerleme geri bildirimi).
- Hedefe ulaşınca: sayaç `success` rengine 200ms crossfade, otomatik ring kapanışı.

### 8.8 Anti-Half-Awake Bekleme Ekranı

- `ink` arka plan, ortada `h2` "Uyanık mısın?"
- Altında `body-sm` `text-muted` "15" → geri sayım (her saniye `text-secondary`'ye geçiş)
- Tek animasyon: 1s döngü pulsing dot (8px, `accent`, opacity 0.4↔1.0)
- Süre dolunca ana ekrana otomatik geçiş.

### 8.9 Emergency PIN Modal

- `scrim` perde + `surface-elevated` modal, `lg` radius, `xl` padding.
- `h2` "Acil Durum Kapatma" + `body-sm` `text-muted` "Bugün 1 hak kaldı"
- 4 kutu input (her biri 56x56, `md` radius, `border`), odaklı kutu `accent` border
- Sayısal klavye
- Yanlış PIN: kutular `danger` border + shake

### 8.10 Settings Ekranı

Standart liste: section başlıkları `label-caps`, her öğe `surface` kart. İçerik: Ses seçimi, Acil PIN ayarla, Hakkında. Toggle/chevron ile gezinme.

## 9. Do's and Don'ts (AI Slop Kara Listesi)

Bu liste, vibecoded-design-tells'in doğrulanmış tell listesi + developersdigest'in 16 deseni + taste-skill kuralları + Paul Bakaus'un LinkedIn tell listesinden derlendi.【turn3fetch0】【turn8search1】【turn4fetch0】

### Yasak (Yapma)

| # | Tell | Açıklama | Kaynak |
|---|---|---|---|
| 1 | AI-mor gradient | Tüm interaktif yüzeylerde mor→mavi gradient. En yüksek ranked tell. | vibecoded-design-tells【turn3fetch0】 |
| 2 | shadcn/Tailwind default görünüm | Customization olmadan shadcn component'leri. | vibecoded-design-tells【turn3fetch0】 |
| 3 | Gradient hero text | Başlıklarda gradient text-fill. | vibecoded-design-tells【turn3fetch0】 |
| 4 | Neon glow / cyan-on-dark | Accent öğelerde radiation blur. | vibecoded-design-tells【turn4fetch0】 |
| 5 | Emoji-as-icon | 🚀⏰✨ gibi emoji'leri UI ikon olarak kullanma. | vibecoded-design-tells【turn3fetch0】 |
| 6 | Centered-hero + 3 kart layout | Jenerik SaaS landing şablonu. | vibecoded-design-tells【turn3fetch0】 |
| 7 | Sol renkli border kart (3-4px) | Purple/blue/gradient stripe. "Em-dash kadar güvenilir AI tell'i." | developersdigest【turn8search1】 |
| 8 | Cardocalypse | Kart içinde kart içinde kart. | Paul Bakaus【turn4fetch0】 |
| 9 | Glassmorphism | Blur + translucent overlay. | Paul Bakaus【turn4fetch0】 |
| 10 | Dev Lucide ikon başlıklar | Başlık üstünde dev yuvarlanmış Lucide ikon. | Paul Bakaus【turn4fetch0】 |
| 11 | Inter / Arial font | Aşırı kullanım, jenerik görünüm. | Paul Bakaus【turn4fetch0】 |
| 12 | "Cream + serif + sage" zarif default | Bir default'u diğeriyle değiştirmek. | vibecoded-design-tells【turn4fetch0】 |
| 13 | Aurora / mesh / blob background | Doğrulanmamış tell (reddedildi). | vibecoded-design-tells【turn3fetch0】 |
| 14 | Elastic/spring micro-interaction | Dağınık animasyon. | taste-skill【turn3fetch2】 |
| 15 | Junior "modal'a gizle" | Karmaşık akışları modal'da gizleme. | Paul Bakaus【turn4fetch0】 |
| 16 | Kodda placeholder comment / emoji | "TODO: implement", 🎉 gibi. | unslop-code【turn3fetch0】 |
| 17 | Gradyan accent border / outline | Mor gradient border. | developersdigest【turn8search1】 |
| 18 | Tüm köşeler pill | Aşırı yuvarlatma. | taste-skill【turn3fetch2】 |

### İlkeler (Yap)

| # | İlke | Açıklama |
|---|---|---|
| 1 | Tek accent rengi | Tüm interaktif öğeler `accent` (amber). İkinci renk yok. |
| 2 | Ton shift ile derinlik | Gölge yerine `ink → surface → surface-elevated` ton farkı. |
| 3 | Hairline border | 1px `border` (#2E2E36). Gölge yok. |
| 4 | Tabular numerals | Saat/sayaç rakamlarında `tnum` — fonksiyonel, dekoratif değil. |
| 5 | Custom SVG ikon | Lucide default değil; project-specific stroke ikon seti. |
| 6 | İki animasyon kuralı | Sadece ring giriş + task tamamlama. Başka yok. |
| 7 | Sticky bottom CTA | Form ekranlarında üstte değil altta aksiyon. |
| 8 | Section başlıkları `label-caps` | "SAAT", "GÖREV" — uppercase, harf aralığı. |

## 10. Referans Repo Kullanımı

Agent'ın bu repoları nasıl kullanacağı:

| Repo | Kullanım Şekli | Ne Zaman |
|---|---|---|
| **google-labs-code/design.md** | Bu DESIGN.md dosyası formatını izler. Her PR'da `npx @google/design.md lint DESIGN.md` çalıştırılır, kontrast/token regression kontrolü yapılır.【turn3fetch1】 | Her design token değişikliğinde |
| **Leonxlnx/taste-skill** | `design-taste-frontend` skill'i agent'a yüklenir. Dial'lar (4/3/5) SKILL.md içinde sabitlenir. Em-dash yasağı uygulanır. | UI kodu yazılmadan önce skill install |
| **JCarterJohnson/vibecoded-design-tells** | `unslop-ui` skill'in tell kataloğu, Bölüm 9 kara listesinin kaynağı. CI'da `devibe_scan.py` scanner çalıştırılabilir (opsiyonel).【turn3fetch0】 | UI PR'larında audit |
| **Chainlift/liftkit** | Spacing token yaklaşımı (ilişkisel) referans alınır. Component'leri doğrudan kullanılmaz (React Native değil, CSS). | Spacing sistemi genişletildiğinde referans |
| **wundercorp/awesome-components** | Ekran implementasyonu öncesi, ilgili component (time picker, toggle, step counter) için prompt/screenshot referansı aranır.【turn0search21】 | Yeni component yazılmadan önce referans arama |

**Önemli:** Bu repolar **kod kopyalama kaynağı değil, karar referansı**. Agent, bir component yazmadan önce awesome-components'te benzerini arayıp referans alır, ama kodu LibreWake design token'larına göre yazar.

## 11. Dark/Light Mode Stratejisi

**Karanlık öncelikli.** Light mode V2'de eklenecek; MVP'de sadece dark. Bu karar, alarm uygulamasının gece kullanım bağlamından gelir. Light mode eklendiğinde:
- `ink` ↔ `#F7F5F2` (warm limestone, design.md örneğinden ilham)【turn3fetch1】
- `text-primary` ↔ `#1A1C1E`
- `accent` aynı kalır (amber, her iki modda çalışır)

## 12. Accessibility

- **Kontrast:** Tüm metin/bg kombinasyonları WCAG AA (4.5:1). design.md CLI ile doğrulanır.
- **Touch target:** Minimum 48x48px. Toggle, gün chip, CTA.
- **Haptics:** Görev tamamlama + yanlış cevap'ta hafif vibration (expo-haptics). Sesli uyarı yok.
- **Font scaling:** Sistem font boyutu takip edilir, ama clock display sabit (layout bozulmasını engellemek için).
- **Screen reader:** Her interaktif öğe için `accessibilityLabel`. Mission akışında ilerleme duyurulur.

---

**İş Analisti Notu:**

Bu DESIGN.md, agent'a **ne görsel kararlar alacağını** söyler. PRD'deki her ekran için layout, component, state ve animasyon tanımlandı. AI Slop kara listesi negatif kısıt olarak netleştirildi. Referans repoların kullanım şekli belirlendi.

Bir sonraki adım **AGENTS.md** olacak — orada branch stratejisi, klasör yapısı, her görev için branch açma protokolü, commit/PR formatı ve bu dokümanları nasıl okuyup uygulayacağı kurallarını yazacağız. Agent'ın PRD + DESIGN'ı referans alarak kod yazma iş akışı orada netleşecek.

Eğer bu DESIGN'da renk paleti, font seçimi veya herhangi bir ekran layout'unda değişiklik istersen, AGENTS.md'ye geçmeden önce netleştirelim — çünkü agent bu token'ları sabit kabul edecek.
