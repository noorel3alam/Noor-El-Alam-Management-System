export const locales=["en","ar"] as const;
export type Locale=(typeof locales)[number];
export const messages={
  en:{appName:"Noor El Alam",subtitle:"Management System",dashboard:"Dashboard",welcome:"Welcome back",signIn:"Sign in",email:"Email address",password:"Password",signOut:"Sign out",role:"Account role",admin:"Administrator",moderator:"Moderator",overview:"Your workspace foundation is ready.",setupTitle:"Next: configure your business modules",setupBody:"Connect Supabase and define the workflows your organization needs before adding operational data.",loginError:"Unable to sign in. Check your details and try again.",profileError:"Your profile is not ready. Contact an administrator."},
  ar:{appName:"نور العالم",subtitle:"نظام الإدارة",dashboard:"لوحة التحكم",welcome:"مرحباً بعودتك",signIn:"تسجيل الدخول",email:"البريد الإلكتروني",password:"كلمة المرور",signOut:"تسجيل الخروج",role:"صلاحية الحساب",admin:"مدير النظام",moderator:"مشرف",overview:"بيئة العمل الأساسية جاهزة.",setupTitle:"الخطوة التالية: إعداد وحدات العمل",setupBody:"اربط Supabase وحدد إجراءات العمل المطلوبة قبل إضافة البيانات التشغيلية.",loginError:"تعذر تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.",profileError:"لم يتم إعداد ملفك الشخصي بعد. يرجى التواصل مع المسؤول."}
} as const;
export function isLocale(value:string):value is Locale{return locales.includes(value as Locale);}
