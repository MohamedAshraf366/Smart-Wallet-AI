import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({ title, subtitle, actions, children }: Props) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 px-4 md:px-8 py-6 md:py-8">
        <header className="flex flex-wrap items-start gap-4 mb-8">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-display font-bold">{title}</h1>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          {actions}
        </header>
        {children}
        <footer className="text-center text-xs text-muted-foreground mt-10 pb-4">
          Smart Wallet Pro AI · إدارة أموالك بذكاء 💜
        </footer>
      </main>
    </div>
  );
}
