/* ==========================================================
   إعداد الاتصال بقاعدة البيانات
   الـURL والمفتاح العام (anon) — المفتاح ده بيشتغل في المتصفح عادي
   ومفيش معاه أي صلاحية كتابة مباشرة: كل الكتابة بتمر بدوال السيرفر.
   لو الملف ده فاضي أو اتمسح، التطبيق بيرجع للتخزين المحلي على الجهاز.
   ========================================================== */
window.BESHRY_CONFIG = {
  supabaseUrl: 'https://wysdifyfpivyruizsvbb.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind5c2RpZnlmcGl2eXJ1aXpzdmJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NDE5NzcsImV4cCI6MjExMzExNzk3N30.tgQ_ETJA746sBT3OyMDfKzKzVhJaWaTl6TqQO_o73YY',
  /* معرّف المكان على جوجل (Place ID).
     سايبه فاضي لحد ما تبويب «بشري ماركت» على جوجل ماب يتحقق.
     لما يتحط هنا، زرار «قيّمنا على جوجل» بيفتح صفحة التقييم على طول.
     مينفعش يتحط رقم مخترع — الرقم بيطلع من جوجل نفسها للمكان. */
  googlePlaceId: ''
};
