# AGENTS.md — LibreWake

LibreWake: reklamsız, offline, açık kaynak, sade bir Android alarm uygulaması.
Expo (prebuild) + React Native + TypeScript.

## Kaynak sırası
1. `.specify/memory/constitution.md` — değişmez ilkeler. Çelişkide bu kazanır.
2. `specs/<NNN-özellik>/` — `spec.md` (ne), `plan.md` (nasıl), `tasks.md` (adımlar).
3. `DESIGN.md` — görsel dil (yenilenene kadar referans).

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

## Merge öncesi zorunlu kontroller
```bash
npm ci
npx tsc --noEmit
npm run lint
npm test
```

## Kod kuralları
- `any` yok. Global state Zustand, ekran içi state `useState`.
- Renk, boşluk, font: yalnızca `src/shared/theme/tokens.ts`.
- Kullanıcıya görünen metinler i18n üzerinden (TR + EN).
- Hata yutma yok; ya ele al ya da yukarı ilet.
- Ağ isteği, analitik, reklam, ücretli SDK yok. Bağımlılıklar MIT veya eşdeğeri.

## Ortam
- Android build: Gradle 9.3.1. Gradle'ı çalıştıran JDK 25 olabilir
  (`JAVA_HOME=/opt/android-studio/jbr`); sistem JDK'sı 27'yi Gradle 9.3 desteklemez.
- React Native Gradle eklentisi `jvmToolchain(17)` ister: JDK 17 sistemde
  kurulu olmalı (`/usr/lib/jvm/java-17-openjdk`). Gradle onu kendisi bulur;
  otomatik indirme (foojay 0.5.0) Gradle 9 ile çöker.
- Sensör ve alarm testleri fiziksel Android cihazda yapılır.
