/**
 * Every word on the site, in English and Turkish. Written separately, not translated word
 * by word (DESIGN.md §6): short, warm, plain about privacy, no promises the app can't keep.
 */
export type Lang = 'en' | 'tr';

export const RELEASE = {
  version: '1.0.0',
  size: '52 MB',
  apk: 'https://github.com/SelcukOzdemir23/librewake/releases/download/v1.0.0/LibreWake-1.0.0.apk',
  page: 'https://github.com/SelcukOzdemir23/librewake/releases/tag/v1.0.0',
  repo: 'https://github.com/SelcukOzdemir23/librewake',
  cert: 'F9:71:66:B3:D0:4F:7F:58:09:84:4F:AE:7C:2A:00:3E:A4:E8:BF:11:5B:E4:42:59:AE:E8:B5:ED:B2:2E:56:B1',
};

/** A sentence with tinted, underlined parts, like the app's editor: [[text]] marks a slot. */
export type Sentence = string;

export const content = {
  en: {
    htmlLang: 'en',
    title: 'LibreWake: an alarm that asks nothing in return',
    description:
      'An open-source Android alarm with missions, an "Are you awake?" check and a streak. No ads, no account, no tracking, no internet.',
    nav: { source: 'Source', other: 'Türkçe', otherHref: 'tr/' },
    hero: {
      lead: 'An alarm that gets you out of bed and asks nothing in return.',
      sentence: 'Ring at [[7:00]] [[on weekdays]], stop after [[3 sums]].' as Sentence,
      download: 'Download for Android',
      meta: `Version ${RELEASE.version} · ${RELEASE.size} · Android 10+`,
      source: 'Read the source',
    },
    nos: ['No ads.', 'No account.', 'No tracking.', 'No internet.'],
    proof: {
      title: 'Check it yourself.',
      body: 'The release APK does not even ask for the internet permission. One command proves it:',
      comment: '# prints nothing',
    },
    missions: {
      title: 'Pick how it stops.',
      body: 'Each alarm can have a mission. It keeps ringing until the mission is done.',
      items: [
        {
          key: 'light',
          name: 'Light',
          line: 'Turn the room light on.',
          detail: 'About 60 lux, held for three seconds. A normal ceiling light is enough.',
        },
        {
          key: 'math',
          name: 'Math',
          line: 'Solve a few sums.',
          detail: 'Easy, medium or hard, one to five sums. A wrong answer brings a new one.',
        },
        {
          key: 'step',
          name: 'Steps',
          line: 'Walk a few steps.',
          detail: 'Ten to a hundred, counted with the screen off. Shaking the phone doesn’t count.',
        },
      ],
    },
    safety: [
      {
        title: 'Are you awake?',
        body: 'Optional, per alarm. A few minutes after it stops, one question. No answer in 60 seconds and it rings again.',
      },
      {
        title: 'An emergency PIN',
        body: 'Real emergencies happen. A four-digit PIN stops a mission alarm, once a day. If a sensor fails, the mission turns into sums: never stuck, never easy.',
      },
      {
        title: 'Sounds and a streak',
        body: 'Six sounds made for LibreWake, or your own file. A quiet history of mornings without snooze, kept on the phone for 90 days.',
      },
    ],
    reliable: {
      title: 'Built to actually ring.',
      items: [
        'Rings with the app closed, the phone idle, and in Doze.',
        'Survives restarts, even before the first unlock, and app updates.',
        'Follows clock and time zone changes; tells you when it missed one.',
        'Walks you through the settings that silently break alarms, including Xiaomi Autostart.',
        'A test alarm rings through the real alarm path, so you know it works on your phone.',
      ],
    },
    open: {
      title: 'Made in the open.',
      body: 'Every feature started as a written spec, with its decisions and tests, before any code. The specs, the constitution and the design system are in the repository.',
      links: [
        { label: 'Specs', href: `${RELEASE.repo}/tree/main/specs` },
        { label: 'Design system', href: `${RELEASE.repo}/blob/main/DESIGN.md` },
        { label: 'Decisions', href: `${RELEASE.repo}/blob/main/docs/DECISIONS.md` },
      ],
    },
    verify: {
      title: 'Install',
      steps: [
        'Download the APK from the release page.',
        'Open it on your phone and allow installing from that source.',
        'Open LibreWake: setup takes a minute and ends with a test alarm.',
      ],
      cert: 'Signing certificate SHA-256',
    },
    footer:
      'MIT licensed. Archivo font under the SIL Open Font License. All sounds made in the repository.',
    shots: {
      home: 'Home: the next alarm as a sentence, and two alarms',
      ring: 'Ringing with the Math mission',
      check: 'The "Are you awake?" check with its countdown',
      history: 'History with a three-day streak',
      editor: 'The alarm editor, one clause per line',
      dark: 'Home in the dark theme',
    },
  },
  tr: {
    htmlLang: 'tr',
    title: 'LibreWake: karşılığında hiçbir şey istemeyen alarm',
    description:
      'Görevleri, "Uyanık mısın?" kontrolü ve serisi olan açık kaynak Android alarmı. Reklam yok, hesap yok, takip yok, internet yok.',
    nav: { source: 'Kaynak kod', other: 'English', otherHref: '../' },
    hero: {
      lead: 'Seni yataktan kaldıran, karşılığında hiçbir şey istemeyen alarm.',
      sentence: '[[Hafta içi]] [[07:00]]’de çal, [[3 işlem]] çözünce sus.' as Sentence,
      download: 'Android için indir',
      meta: `Sürüm ${RELEASE.version} · ${RELEASE.size} · Android 10+`,
      source: 'Kaynak kodu oku',
    },
    nos: ['Reklam yok.', 'Hesap yok.', 'Takip yok.', 'İnternet yok.'],
    proof: {
      title: 'Kendin kontrol et.',
      body: 'Yayın APK’sı internet iznini istemiyor bile. Tek komutla görebilirsin:',
      comment: '# hiçbir şey yazdırmaz',
    },
    missions: {
      title: 'Nasıl susacağını seç.',
      body: 'Her alarma bir görev verebilirsin. Görev bitene kadar çalmaya devam eder.',
      items: [
        {
          key: 'light',
          name: 'Işık',
          line: 'Odanın ışığını aç.',
          detail: 'Yaklaşık 60 lüks, üç saniye. Normal bir tavan ışığı yeter.',
        },
        {
          key: 'math',
          name: 'Matematik',
          line: 'Birkaç işlem çöz.',
          detail: 'Kolay, orta ya da zor; bir ile beş işlem. Yanlış cevapta yeni soru gelir.',
        },
        {
          key: 'step',
          name: 'Adım',
          line: 'Biraz yürü.',
          detail: 'On ile yüz adım, ekran kapalıyken de sayılır. Telefonu sallamak sayılmaz.',
        },
      ],
    },
    safety: [
      {
        title: 'Uyanık mısın?',
        body: 'İsteğe bağlı, alarm başına. Alarm sustuktan birkaç dakika sonra tek bir soru. 60 saniye içinde cevap yoksa tekrar çalar.',
      },
      {
        title: 'Acil PIN',
        body: 'Gerçek acil durumlar olur. Dört haneli bir PIN görevli alarmı günde bir kez durdurur. Sensör bozulursa görev işleme dönüşür: ne takılır ne kolaylaşır.',
      },
      {
        title: 'Sesler ve seri',
        body: 'LibreWake için yapılmış altı ses ya da kendi dosyan. Ertelemeden geçen sabahların sessiz bir geçmişi, 90 gün telefonda.',
      },
    ],
    reliable: {
      title: 'Gerçekten çalmak için yapıldı.',
      items: [
        'Uygulama kapalıyken, telefon boştayken ve Doze’dayken çalar.',
        'Yeniden başlatmadan sonra, ilk kilit açılmadan önce bile, ve güncellemelerden sonra çalar.',
        'Saat ve saat dilimi değişikliklerine uyar; bir alarmı kaçırırsa söyler.',
        'Alarmları sessizce bozan ayarlarda, Xiaomi Otomatik başlat dahil, adım adım yol gösterir.',
        'Test alarmı gerçek alarm yolundan çalar; telefonunda çalıştığını bilirsin.',
      ],
    },
    open: {
      title: 'Açıkta yapıldı.',
      body: 'Her özellik koddan önce yazılı bir spec olarak başladı: kararları ve testleriyle. Spec’ler, anayasa ve tasarım sistemi depoda.',
      links: [
        { label: 'Spec’ler', href: `${RELEASE.repo}/tree/main/specs` },
        { label: 'Tasarım sistemi', href: `${RELEASE.repo}/blob/main/DESIGN.md` },
        { label: 'Kararlar', href: `${RELEASE.repo}/blob/main/docs/DECISIONS.md` },
      ],
    },
    verify: {
      title: 'Kurulum',
      steps: [
        'APK’yı sürüm sayfasından indir.',
        'Telefonda aç ve o kaynaktan yüklemeye izin ver.',
        'LibreWake’i aç: kurulum bir dakika sürer ve bir test alarmıyla biter.',
      ],
      cert: 'İmza sertifikası SHA-256',
    },
    footer:
      'MIT lisanslı. Archivo yazı tipi SIL Open Font License ile. Tüm sesler depoda üretildi.',
    shots: {
      home: 'Ana ekran: sonraki alarm bir cümle olarak ve iki alarm',
      ring: 'Matematik göreviyle çalan alarm',
      check: 'Geri sayımlı "Uyanık mısın?" kontrolü',
      history: 'Üç günlük seriyle geçmiş',
      editor: 'Alarm düzenleyici, her parça kendi satırında',
      dark: 'Karanlık temada ana ekran',
    },
  },
} as const;
