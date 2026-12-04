# AGENTS.md — LibreWake

LibreWake: reklamsız, offline, açık kaynak, sade bir Android alarm uygulaması.
Expo (prebuild) + React Native + TypeScript.

## Kaynak sırası
1. `.specify/memory/constitution.md` — değişmez ilkeler. Çelişkide bu kazanır.
2. `specs/<NNN-özellik>/` — `spec.md` (ne), `plan.md` (nasıl), `tasks.md` (adımlar).
3. `DESIGN.md` — görsel dil ve ses tonu (token'lar, bileşenler, yasaklar).

Spec'te olmayan bir şeyi kodlama. Belirsizlik varsa dur, kullanıcıya sor.

## İş akışı (Spec Kit)
`/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks`
→ `/speckit-analyze` → `/speckit-implement`

## Git
- Tek ana dal: `main`. Doğrudan `main`'e commit yok.
- Spec işleri: Spec Kit'in açtığı `NNN-kisa-isim` branch'i.
  Spec dışı işler: `chore/…`, `fix/…`, `docs/…`.
- Conventional Commits: `feat(scope): …`, `fix`, `refactor`, `test`, `chore`, `docs`.
- Branch bitince: push → PR → kullanıcı onayı → `main`'e merge → branch silinir.

## Yapı
- `app/`: Expo Router ekranları (ana ekran, `alarm/[id]` düzenleyici).
- `src/features/*`: özellik mantığı; `src/shared/*`: tema, i18n, ortak bileşenler.
- `modules/alarm-core/`: projeye ait Kotlin alarm çekirdeği (yerel Expo modülü).
  Alarmların tek doğruluk kaynağı burası; JS tarafı sadece önbellek.
- `android/` **üretilir** (`npx expo prebuild --platform android --clean`), commit edilmez.
  Native ayarlar `app.json`, `plugins/` ve modülün manifest'inde.

## Merge öncesi zorunlu kontroller
```bash
npm ci
npx tsc --noEmit
npm run lint
npm test
# native değişiklik varsa:
(cd android && ./gradlew :alarm-core:testDebugUnitTest assembleDebug)
```

## Kod kuralları
- `any` yok. Global state Zustand, ekran içi state `useState`.
- Renk, boşluk, font: yalnızca `src/shared/theme/tokens.ts`.
- Kullanıcıya görünen metinler i18n üzerinden (TR + EN).
- Hata yutma yok; ya ele al ya da yukarı ilet.
- Ağ isteği, analitik, reklam, ücretli SDK yok. Bağımlılıklar MIT veya eşdeğeri.

## Ortam
- Android build: Gradle 9.3.1 + **JDK 17**. `JAVA_HOME` bir JDK 17'yi göstermeli
  (bu makinede `~/.local/opt/jdk-17.0.21+9`), `ANDROID_HOME=~/Android/Sdk`.
  - RN Gradle eklentisi `jvmToolchain(17)` ister; JDK 17 bulunamazsa otomatik
    indirme (foojay 0.5.0) Gradle 9'da çöker.
  - JDK 24+ ile CMake adımı "restricted method" uyarısıyla kırılır.
  - Makineye özel `org.gradle.java.home` repoya yazılmaz.
- Sensör ve alarm testleri fiziksel Android cihazda yapılır.
