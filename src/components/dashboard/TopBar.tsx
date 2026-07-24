import { Search, Bell, Plus } from "lucide-react";

export function TopBar() {
  return (
    <header className="flex items-center gap-4 mb-8">
      <div className="flex-1">
        <h1 className="text-2xl md:text-3xl font-display font-bold">
          مرحباً، <span className="gradient-text">Mohamed Ashraf</span> 👋
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          هذه نظرة سريعة على وضعك المالي اليوم
        </p>
      </div>

      <div className="hidden md:flex items-center gap-2 bg-card/60 backdrop-blur border border-border rounded-full px-4 py-2 w-72">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input
          placeholder="ابحث عن معاملة، فاتورة، محفظة..."
          className="bg-transparent outline-none text-sm flex-1 placeholder:text-muted-foreground"
        />
      </div>

      <button className="relative w-10 h-10 grid place-items-center rounded-full bg-card border border-border hover:bg-muted transition">
        <Bell className="w-4 h-4" />
        <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-accent-pink" />
      </button>

      <button className="hidden sm:flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow hover:opacity-90 transition">
        <Plus className="w-4 h-4" />
        <span>معاملة جديدة</span>
      </button>
    </header>
  );
}
