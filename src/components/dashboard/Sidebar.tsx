import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  PieChart,
  Target,
  Receipt,
  Bell,
  Settings,
  Sparkles,
  LogIn,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { to: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { to: "/wallets", label: "المحافظ", icon: Wallet },
  { to: "/transactions", label: "المعاملات", icon: ArrowLeftRight },
  { to: "/analytics", label: "التحليلات", icon: PieChart },
  { to: "/goals", label: "الأهداف", icon: Target },
  { to: "/invoices", label: "الفواتير", icon: Receipt },
  { to: "/notifications", label: "الإشعارات", icon: Bell },
  { to: "/notification-preferences", label: "تفضيلات التنبيهات", icon: Bell },
  { to: "/settings", label: "الإعدادات", icon: Settings },
] as const;

export function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, signOut } = useAuth();
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "";
  const initial = displayName ? displayName[0].toUpperCase() : "?";

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-sidebar border-l border-sidebar-border min-h-screen p-5 gap-2 sticky top-0">
      <Link to="/" className="flex items-center gap-3 mb-8 px-2">
        <div className="w-10 h-10 rounded-xl gradient-primary grid place-items-center shadow-glow">
          <Sparkles className="w-5 h-5 text-primary-foreground" />
        </div>
        <div className="leading-tight">
          <div className="font-display font-bold text-base">Smart Wallet</div>
          <div className="text-[11px] text-muted-foreground">Pro AI</div>
        </div>
      </Link>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                active
                  ? "gradient-primary text-primary-foreground shadow-glow"
                  : "text-sidebar-foreground hover:bg-sidebar-accent"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        {user ? (
          <div className="card-glass rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-primary grid place-items-center text-primary-foreground font-bold shrink-0">
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate">{displayName}</div>
              <div className="text-[10px] text-muted-foreground truncate">{user.email}</div>
            </div>
            <button
              onClick={() => signOut()}
              title="تسجيل الخروج"
              className="w-8 h-8 grid place-items-center rounded-lg bg-background/60 border border-border hover:bg-muted transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="card-glass rounded-2xl p-3 flex items-center gap-3 hover:shadow-glow transition"
          >
            <div className="w-10 h-10 rounded-full gradient-primary grid place-items-center">
              <LogIn className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold">تسجيل الدخول</div>
              <div className="text-[10px] text-muted-foreground">احفظ بياناتك سحابياً</div>
            </div>
          </Link>
        )}

        <div className="card-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-accent-pink" />
            <span className="text-xs font-semibold">ترقية إلى Pro</span>
          </div>
          <p className="text-[11px] text-muted-foreground mb-3">
            افتح كل ميزات الذكاء الاصطناعي وتحليلات لا محدودة.
          </p>
          <button className="w-full py-2 rounded-lg gradient-primary text-primary-foreground text-xs font-semibold shadow-glow">
            الترقية الآن
          </button>
        </div>
      </div>
    </aside>
  );
}
