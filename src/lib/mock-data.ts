export type WalletType = "cash" | "bank" | "card" | "crypto" | "savings" | "investment";

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  currency: string;
  color: string;
}

export interface Transaction {
  id: string;
  title: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  walletId: string;
  icon: string;
}

export const wallets: Wallet[] = [
  { id: "w1", name: "المحفظة النقدية", type: "cash", balance: 4820, currency: "EGP", color: "from-violet-500 to-fuchsia-500" },
  { id: "w2", name: "الحساب الرئيسي", type: "bank", balance: 28450, currency: "EGP", color: "from-pink-500 to-rose-500" },
  { id: "w3", name: "بطاقة Visa", type: "card", balance: -1250, currency: "EGP", color: "from-indigo-500 to-purple-500" },
  { id: "w4", name: "محفظة العملات الرقمية", type: "crypto", balance: 6120, currency: "USDT", color: "from-fuchsia-500 to-pink-600" },
  { id: "w5", name: "الادخار", type: "savings", balance: 15200, currency: "EGP", color: "from-purple-500 to-violet-600" },
  { id: "w6", name: "الاستثمار", type: "investment", balance: 22300, currency: "EGP", color: "from-rose-500 to-pink-500" },
];

export const transactions: Transaction[] = [
  { id: "t1", title: "راتب شهر نوفمبر", category: "راتب", amount: 12000, type: "income", date: "2026-07-10", walletId: "w2", icon: "💼" },
  { id: "t2", title: "سوبر ماركت العثيم", category: "بقالة", amount: 340, type: "expense", date: "2026-07-11", walletId: "w1", icon: "🛒" },
  { id: "t3", title: "اشتراك Netflix", category: "ترفيه", amount: 56, type: "expense", date: "2026-07-11", walletId: "w3", icon: "🎬" },
  { id: "t4", title: "مطعم إيطالي", category: "مطاعم", amount: 210, type: "expense", date: "2026-07-12", walletId: "w3", icon: "🍝" },
  { id: "t5", title: "بيع BTC", category: "استثمار", amount: 1800, type: "income", date: "2026-07-12", walletId: "w4", icon: "₿" },
  { id: "t6", title: "فاتورة الكهرباء", category: "فواتير", amount: 420, type: "expense", date: "2026-07-09", walletId: "w2", icon: "⚡" },
  { id: "t7", title: "أوبر - مشاوير", category: "مواصلات", amount: 95, type: "expense", date: "2026-07-13", walletId: "w1", icon: "🚗" },
  { id: "t8", title: "عمل حر - مشروع", category: "دخل إضافي", amount: 2400, type: "income", date: "2026-07-08", walletId: "w2", icon: "💻" },
];

export const monthlyTrend = [
  { month: "فبراير", income: 12500, expense: 8200 },
  { month: "مارس", income: 13200, expense: 9100 },
  { month: "أبريل", income: 12800, expense: 7800 },
  { month: "مايو", income: 14100, expense: 10200 },
  { month: "يونيو", income: 13400, expense: 8900 },
  { month: "يوليو", income: 15200, expense: 9600 },
];

export const categoryBreakdown = [
  { name: "مطاعم", value: 2100, color: "oklch(0.72 0.24 350)" },
  { name: "بقالة", value: 1450, color: "oklch(0.68 0.22 300)" },
  { name: "مواصلات", value: 780, color: "oklch(0.70 0.18 220)" },
  { name: "ترفيه", value: 620, color: "oklch(0.75 0.18 155)" },
  { name: "فواتير", value: 1200, color: "oklch(0.80 0.16 80)" },
];

export const savingsGoals = [
  { id: "g1", title: "شراء سيارة", current: 28000, target: 60000, emoji: "🚗" },
  { id: "g2", title: "رحلة اليابان", current: 8400, target: 15000, emoji: "🗾" },
  { id: "g3", title: "صندوق الطوارئ", current: 12000, target: 20000, emoji: "🛟" },
];

export const aiInsights = [
  {
    id: "ai1",
    tone: "warning" as const,
    title: "تنبيه ذكي",
    body: "أنفقت 38% أكثر على المطاعم مقارنة بالشهر الماضي. حاول تقليل الطلبات الخارجية هذا الأسبوع.",
  },
  {
    id: "ai2",
    tone: "info" as const,
    title: "توقع الرصيد",
    body: "بمعدل الصرف الحالي، سينخفض رصيد المحفظة النقدية إلى الصفر خلال 12 يوم تقريباً.",
  },
  {
    id: "ai3",
    tone: "success" as const,
    title: "فرصة ادخار",
    body: "لاحظت اشتراكين لم تستخدمهما منذ 45 يوم. إلغاؤهما يوفر 84 ريال شهرياً.",
  },
];

export const totalBalance = wallets.reduce((s, w) => s + w.balance, 0);
