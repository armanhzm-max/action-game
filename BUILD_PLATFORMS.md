# راهنمای ساخت نسخهٔ ویندوز (`.exe`) و اندروید (`.apk`) بازی «شبِ سربی»

این مخزن به صورت کامل برای سه پلتفرم **وب**، **ویندوز دسکتاپ (Electron)** و **اندروید موبایل (Capacitor + کنترل لمسی + PWA)** پیکربندی شده است (`vite.config.ts` با `base: './'`).

---

## ۱. نسخهٔ ویندوز (`.exe` نصابی و Portable)

فایل‌های اجرایی ویندوز در پوشهٔ `desktop/` و تنظیمات خروجی در `electron-builder.json` قرار دارند:
- `desktop/main.cjs` — پنجرهٔ دسکتاپ تمام‌صفحه/۱۶:۹ با پشتیبانی مستقیم از بیلد `dist/index.html`
- `desktop/preload.cjs` — پل امن محیط ویندوز
- `electron-builder.json` — ساخت هم‌زمان نسخهٔ نصابی (`NSIS`) و بدون نیاز به نصب (`Portable`) برای ویندوز ۶۴ بیتی

### دستورات ساخت روی سیستم ویندوز (یا CI دارای Electron):
```bash
npm install
npm install --save-dev electron electron-builder
npm run build:windows
```
خروجی `.exe` در پوشهٔ `release-windows/` ایجاد می‌شود. همچنین برای اجرای فوری بدون بسته‌بندی:
```bash
npm run desktop:run
```

---

## ۲. نسخهٔ اندروید (`.apk` و کنترل لمسی تمام‌صفحه)

بازی به‌صورت خودکار صفحات لمسی اندروید را تشخیص می‌دهد و **دستهٔ لمسی روی صفحه (حرکت، پرش، نشستن، غلت، شلیک، قنداق، خشاب، پانسمان و اینونتوری)** را فعال می‌کند. همچنین حالت افقی (`orientation: "landscape"`) در `public/manifest.webmanifest` و تنظیمات رسمی Capacitor در `capacitor.config.json` آماده است.

### روش اول: خروجی `.apk` بومی اندروید با Capacitor + Gradle
(نیازمند Android Studio / Android SDK و Java JDK روی سیستم شما):
```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run android:init
npm run build:android
```
فایل `.apk` خروجی در مسیر زیر ساخته می‌شود:
`android/app/build/outputs/apk/debug/app-debug.apk`

### روش دوم: نصب مستقیم روی گوشی اندروید بدون نیاز به Android Studio (PWA تمام‌صفحه)
با باز کردن نسخهٔ بیلدشده روی مرورگر Chrome گوشی اندروید و زدن گزینهٔ **Add to Home Screen / نصب برنامه**، بازی به‌عنوان اپلیکیشن تمام‌صفحه افقی با کنترل‌های لمسی روی گوشی نصب و اجرا می‌شود.
