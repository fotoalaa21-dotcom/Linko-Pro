# Linko Pro

قواعد قبل أي تعديل:
- افحص الكود الحالي أولاً وتأكد أن المشكلة موجودة فعلاً، ولا تكرر دوالاً أو مكونات موجودة.
- مسموح لك تعديل المصادقة وSSO وقواعد Firestore فقط بالقدر المذكور في هذا البرومنت. لا تغيّر منطق الدفع أو أي ميزة أخرى، ولا تنشر للإنتاج بدون إذني.
- الأسرار تُقرأ من متغيرات البيئة على الخادم فقط. لا تضعها في الواجهة ولا في متغيرات VITE_ ولا في الكود.
- بعد التنفيذ: اعرض الملفات المعدلة فعلاً، وشغّل lint والبناء، وأبلغ بالنتيجة بصدق.

## الربط مع المتجر الأساسي

1) SSO غير مكتمل: لا يوجد في الواجهة أي كود يقرأ sso_code، والمسار POST /api/subsites/sso/verify مفتوح لأي شخص ويرجع بيانات المستخدم ولا ينشئ جلسة.
- استبدله بمسار POST /api/auth/sso-exchange { code, slug }: يتحقق من المتجر عبر callMainSiteEndpoint ويرسل targetOrigin = APP_URL، ثم adminAuth.createCustomToken(user.uid) ويرجع { customToken } فقط. أبقِ rate limit.
- الواجهة: إذا وُجد /?sso_code= استدعِ المسار، ثم signInWithCustomToken، وامسح الرمز من الرابط، ووجّه للوحة. لا توجّه إلى صفحة الدخول أثناء التحقق.
- احذف الدالة القديمة من src/utils/mainSiteSync.ts.

2) التجديد: server.ts يرسل restaurantId ثابتاً من ALAA_SUBSITE_RESTAURANT_ID بدون tenantId، فلا يمكن تمييز المشتركين. أرسل:
  { restaurantId: ALAA_SUBSITE_RESTAURANT_ID, tenantId: معرّف المشترك, ownerUid: req.authUid, email: req.authEmail, plan, amount, paymentReference }
- تأكد على الخادم أن المستخدم يملك هذا tenantId. لا تأخذ email أو ownerUid من جسم الطلب.

3) التفعيل: مسار خادم يستدعي GET {MAIN_SITE_URL}/api/subsites/subscription-status?tenantId=... بترويسة x-sync-api-key، وعند approved يحدّث tenants (plan, status, expiresAt) بـ firebase-admin. استدعه عند فتح اللوحة وبزر "تحديث الحالة"، مع كاش 5 دقائق.

## البصمة

4) البصمة عندك WebAuthn حقيقي ويتحقق منه الخادم، لا تعد كتابتها. فقط:
- حدّد rpID و origin من APP_URL أو قائمة نطاقات مسموحة، بدل ترويسة x-forwarded-host.
- في /api/auth/passkey/login/options لا تكشف هل البريد له بصمة (رسالة عامة واحدة).
- ابقَ الدخول بالبريد و Google ظاهراً دائماً.

## الإحصائيات

5) البطاقات (إجمالي المشاهدات، المتوسط اليومي، أعلى دولة، النقرات، أكثر رابط، معدل النقر، المصادر، الجغرافيا) موجودة في AnalyticsPanel.tsx، لا تكررها.
- الناقص: trackPublicProfileView يمنع التكرار بـ sessionStorage طوال عمر التبويب، وليس لمدة 30 دقيقة. غيّره ليخزن وقت آخر زيارة في localStorage ويحتسب زيارة جديدة بعد 30 دقيقة، مع try/catch.
- إذا كان نص الواجهة يذكر Cookies صحّحه ليذكر التخزين المحلي.

## الواجهة

6) في "بياناتي والروابط الذكية": انقل بطاقة التقييم "كيف تجربتك مع Linkin Pro؟" (DashboardBanners.tsx) إلى آخر القسم، بعد زر الحفظ.
