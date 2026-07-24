import { createFileRoute, Link } from "@tanstack/react-router";
import { User, Globe, Shield, CreditCard, Bell } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "الإعدادات — Smart Wallet Pro AI" },
      { name: "description", content: "خصص حسابك، عملتك، وإشعاراتك." },
    ],
  }),
  component: SettingsPage,
});

const sections = [
  { icon: User, title: "الحساب الشخصي", desc: "الاسم، البريد الإلكتروني، الصورة الشخصية", to: "/settings" as const },
  { icon: Globe, title: "اللغة والعملة", desc: "العربية · الجنيه المصري (EGP)", to: "/settings" as const },
  { icon: Shield, title: "الأمان", desc: "كلمة المرور، التحقق بخطوتين، الجلسات النشطة", to: "/settings" as const },
  { icon: CreditCard, title: "الاشتراك والفوترة", desc: "الخطة الحالية: مجانية — رقّي إلى Pro", to: "/settings" as const },
  { icon: Bell, title: "تفضيلات الإشعارات", desc: "التنبيهات، القنوات، ووقت الهدوء", to: "/notification-preferences" as const },
];

function SettingsPage() {
  return (
    <DashboardLayout title="الإعدادات" subtitle="تحكم كامل بحسابك وتجربتك">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.title}
              to={s.to}
              className="card-glass rounded-2xl p-5 flex items-start gap-4 text-right hover:shadow-glow transition"
            >
              <div className="w-11 h-11 rounded-xl gradient-primary grid place-items-center shrink-0">
                <Icon className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold mb-1">{s.title}</div>
                <div className="text-xs text-muted-foreground leading-relaxed">{s.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 card-glass rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
        <div>
          <div className="font-display font-bold mb-1">جاهز لتفعيل الحفظ السحابي؟</div>
          <p className="text-xs text-muted-foreground max-w-md">
            فعّل Lovable Cloud للحصول على تسجيل دخول، قاعدة بيانات، وربط ذكاء اصطناعي حقيقي.
          </p>
        </div>
        <button className="gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2.5 rounded-full shadow-glow whitespace-nowrap">
          تفعيل Cloud
        </button>
      </div>
    </DashboardLayout>
  );
}
