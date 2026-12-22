<div align="center">

# ⚡ NEXUS STORE

**متجر شحن ألعاب وبطاقات رقمية سريع ومتجاوب للموبايل (Mobile-First)**  
تجربة عصرية بـ 5 ثيمات نيون متحركة، مزامنة فورية عبر Firebase، وطلب مباشر عبر واتساب.

[![Live Demo](https://img.shields.io/badge/Live-Nexus%20Store-ef4444?style=for-the-badge)](https://7odamido1811-ship-it.github.io/NEXUS-STORE/)
![Version](https://img.shields.io/badge/Version-v2.2.0-8b5cf6?style=for-the-badge)
![Games](https://img.shields.io/badge/Catalog-50%20Titles-06b6d4?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Active-22c55e?style=for-the-badge)

</div>

## ✨ أبرز المميزات

- **كتالوج جاهز من 50 لعبة وبطاقة**: باتل رويال، شوتر، كورة، استراتيجية، أنمي وRPG، تطبيقات لايف، وبطاقات وأكواد (`ID` & `Redeem Code`).
- **5 ثيمات نيون متحركة**: `Crimson` · `Violet` · `Cyan` · `Gold` · `Emerald` مع حفظ تلقائي لاختيار المستخدم.
- **عروض فلاش سيل بعدّاد تنازلي لايف**: بانر ترويجي قابل للتخصيص والربط المباشر بأي لعبة أو باقة.
- **تصفح سريع وسلس**: شريط تصنيفات أفقي سريع + قائمة جانبية زجاجية بتعتيم وقفل للخلفية + بحث فوري.
- **طلب فوري عبر واتساب**: توزيع تلقائي للطلبات على فريق الشحن مع حفظ آخر `ID` للعميل ونسخ سريع بضغطة.
- **بادجات وأيقونات ذكية**: دعم صور حقيقية للألعاب مع بديل أيقونة ملوّنة تلقائيًا وبادجات `🔥 الأكثر طلبًا` و `⚡ عرض خاص`.
- **دعم PWA**: قابل للتثبيت كأيقونة تطبيق على الموبايل.

## 🛠️ لوحة تحكم المطور (Live CMS)

- تعديل اسم وسعر أي باقة أو إضافة **عدد باقات غير محدود** لكل لعبة.
- إضافة ألعاب جديدة أو حذفها مع نافذة تأكيد.
- رفع/ربط روابط صور الألعاب مع معاينة فورية.
- التحكم الكامل في **العروض والفلاش سيل** ومدة العدّاد التنازلي.
- **مزامنة فورية عبر Firebase Realtime Database**: زر `نشر للكل` يحدّث الكتالوج والعروض لكل الزوار لحظيًا بدون إعادة رفع الملفات على GitHub.

## 📁 هيكل الملفات

```text
NEXUS-STORE/
├── index.html      # هيكل الصفحة والنوافذ والـ Splash
├── style.css       # التصميم، الثيمات الـ 5، والأنيميشن
├── script.js       # المنطق، Firebase، وطلبات واتساب
├── catalog.json    # الكتالوج الاحتياطي (50 لعبة وبطاقة)
├── update.json     # الإصدار، قواعد التسعير، وفريق الشحن
├── reprice.js      # سكربت إعادة تسعير وتوليد الكتالوج
└── serve.js        # سيرفر محلي للتجربة (localhost:3000)
```

## 🚀 التشغيل المحلي

```bash
node serve.js
```

ثم افتح المتصفح على `http://localhost:3000`.

لإعادة توليد `catalog.json` بناءً على إعدادات `update.json`:

```bash
node reprice.js
```

## 🌐 روابط المتجر والتواصل

- **الموقع المباشر:** [7odamido1811-ship-it.github.io/NEXUS-STORE](https://7odamido1811-ship-it.github.io/NEXUS-STORE/)
- **تيليجرام المطور:** [@oda_mostafa](https://t.me/oda_mostafa)
- **قناة عروض تيليجرام:** [@nexsstore11](https://t.me/nexsstore11)
- **تيك توك:** [@nexus_store_11](https://tiktok.com/@nexus_store_11)
- **قناة واتساب:** [اضغط هنا للانضمام](https://whatsapp.com/channel/0029VbEeXxBHQbRyAFo5dA2f)

<div align="center">
  جميع الحقوق محفوظة لـ <strong>Nexus Store</strong>
</div>
