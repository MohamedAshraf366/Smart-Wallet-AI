import { createFileRoute } from "@tanstack/react-router";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { WalletsGrid } from "@/components/dashboard/WalletsGrid";
import { TransactionsList } from "@/components/dashboard/TransactionsList";
import { CashflowChart, CategoryPie } from "@/components/dashboard/Charts";
import { AIInsights, SavingsGoals } from "@/components/dashboard/AIInsights";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "لوحة التحكم — Smart Wallet Pro AI" },
      { name: "description", content: "إدارة أموالك الشخصية والتجارية بذكاء اصطناعي متقدم." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 px-4 md:px-8 py-6 md:py-8">
        <TopBar />
        <StatsGrid />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          <div className="xl:col-span-2">
            <CashflowChart />
          </div>
          <CategoryPie />
        </div>

        <WalletsGrid />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          <div className="xl:col-span-2">
            <TransactionsList />
          </div>
          <AIInsights />
        </div>

        <SavingsGoals />

        <footer className="text-center text-xs text-muted-foreground mt-10 pb-4">
          Smart Wallet Pro AI · إدارة أموالك بذكاء 💜
        </footer>
      </main>
    </div>
  );
}
