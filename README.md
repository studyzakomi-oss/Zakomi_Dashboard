<div dir="rtl">

# حياتي

تطبيق Android من **zakomi TECH** لتنظيم اليوم: الصلاة والأذكار والقرآن، والروتين، والدراسة، والمهام، مع تتبع شهري. مجاني ومفتوح المصدر، وبياناتك تبقى على جهازك.

[English below](#hayati)

- **دون إنترنت:** لا يطلب التطبيق صلاحية الإنترنت أصلًا. لا حسابات ولا إعلانات ولا تحليلات.
- **مواقيت الصلاة** محسوبة على الجهاز لأكثر من 80 مدينة أو لأي إحداثيات، مع تنبيهات اختيارية لكل صلاة. **المواقيت تقريبية:** طابقها مع مسجدك واضبط الفرق بالدقائق.
- **تقويم واحد لكل شيء:** المواعيد والحصص والامتحانات، والمهام، والمراجعة، والمحتوى، والصلوات، مع التاريخ الهجري التقديري وتذكير اختياري قبل كل موعد. ثلاثة عروض: شهر، وأسبوع، والقادم.
- **اقتراحات ذكية على الجهاز:** قواعد واضحة في `src/lib/tips.js`، دون ذكاء اصطناعي ولا إنترنت. توزّع المتأخرات على الأيام الأخف، وتجد وقتًا فارغًا لأهم مهمة، وتذكّر بالامتحان القريب.
- **عناصر يومية** تختارها وتعدّلها وتوقفها كما تشاء.
- **الهاتف والتابلت**، طولًا وعرضًا، بمظهر فاتح أو داكن.
- **تصدير واستيراد** بصيغة JSON.

## التثبيت

1. افتح صفحة [Releases](../../releases/latest) من هاتفك، ونزّل الملف المنتهي بـ `.apk`.
2. افتحه. إن طلب Android السماح بالتثبيت من هذا المصدر فوافق.
3. للتحديث: ثبّت الإصدار الجديد فوق القديم، وتبقى بياناتك.

يلزم Android 8 أو أحدث. حذف التطبيق يحذف بياناته، فاحفظ نسخة من الإعدادات قبل ذلك.

للتأكد من سلامة الملف، قارن ناتج `sha256sum hayati-*.apk` بالملف `.sha256` المرفق.

## البناء

يلزم Node 24 وJDK 21 وAndroid SDK (المنصة 37).

```sh
npm ci
npm test          # الاختبارات
npm run dev       # الواجهة في المتصفح
npm run apk       # android/app/build/outputs/apk/debug/app-debug.apk
```

يبني GitHub Actions نسخة تجريبية مع كل push، ويجرّبها على محاكي Android. معرّفها مختلف (`.debug`) فلا تتعارض مع النهائية. خطوات النشر في [docs/RELEASE.md](docs/RELEASE.md).

## البنية

| المسار | المحتوى |
|---|---|
| `src/storage/` | طبقة التخزين: `doc` و`collection` و`onSnapshot` فوق SQLite |
| `src/lib/` | حسابات خالصة: المواقيت، والتواريخ، والتتبع، والاستيراد |
| `src/screens/` | الأقسام |
| `src/ui/` | الأجزاء المشتركة والنماذج والأفعال |
| `src/vendor/zkchar.js` | شخصية zakomi TECH، تُرسم ثابتة |
| `src/i18n/` | النصوص. لإضافة لغة انسخ `ar.js` |
| `android/app/src/main/java/` | SQLite والتنبيهات والملفات |

</div>

---

# Hayati

An Android app for organising your day: prayers, adhkar, Quran, routines, study and tasks, with a monthly tracker. Free and open source. The interface is in Arabic (right to left), and more languages can be added.

- **Offline:** the app does not even request the internet permission. No accounts, ads or analytics. Your data stays on your device.
- **Prayer times** are computed on the device for 80+ cities or any coordinates, with an optional reminder per prayer. **They are approximate:** check them against your local mosque and adjust by minutes.
- **One calendar:** events, classes, exams, tasks, reviews, content and prayers, with approximate Hijri dates and optional reminders.
- **On-device suggestions:** plain rules, no AI service and no network.
- **Daily items** you choose, edit and pause.
- **Phones and tablets**, portrait and landscape.
- **JSON export and import.**

## Install

Open [Releases](../../releases/latest) on your phone, download the `.apk` file and open it. Allow installation from this source if Android asks. Install newer versions over the old one to keep your data. Requires Android 8 or later. Uninstalling deletes your data, so export a copy first.

## Build

Requires Node 24, JDK 21 and the Android SDK (platform 37).

```sh
npm ci
npm test
npm run dev       # UI in a browser
npm run apk       # android/app/build/outputs/apk/debug/app-debug.apk
```

GitHub Actions builds a debug APK on every push and runs it on an Android emulator. For releases see [docs/RELEASE.md](docs/RELEASE.md).

## License

[MIT](LICENSE). The bundled Tajawal font is under the [SIL Open Font License 1.1](public/Tajawal-OFL.txt). The zakomi TECH name, Z logo and character (`src/ui/brand.js`, `src/vendor/zkchar.js`, launcher icon) are brand assets and are not covered by the MIT license; replace them in forks.
