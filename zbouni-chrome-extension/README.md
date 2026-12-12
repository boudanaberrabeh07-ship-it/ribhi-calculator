# LeadLeak — Chrome Extension

LeadLeak is a Chrome extension MVP for managing and following up with prospective customers.

## التثبيت المحلي
1. نزّل مجلد `zbouni-chrome-extension` كاملًا إلى جهازك.
2. افتح Chrome واكتب `chrome://extensions` في شريط العنوان.
3. فعّل **Developer mode / وضع المطوّر**.
4. اختر **Load unpacked / تحميل إضافة غير مضغوطة**.
5. حدّد مجلد `zbouni-chrome-extension`.

## ما تتضمنه النسخة 1.0
- إضافة عميل وبيانات الاتصال والمصدر والملاحظات.
- إرفاق رابط الصفحة الحالية بعد ضغط المستخدم.
- تغيير حالة العميل وحذفه والبحث عنه.
- حفظ البيانات باستخدام `chrome.storage.local`.

## حدود النسخة
البيانات محفوظة محليًا في ملف تعريف Chrome الحالي فقط. لا يوجد حتى الآن تسجيل دخول أو مزامنة سحابية أو اشتراك مدفوع أو نشر في Chrome Web Store. لا تُدخل بيانات حساسة في النسخة التجريبية.