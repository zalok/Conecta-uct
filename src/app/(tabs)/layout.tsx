import { AppHeader } from "@/components/app/app-header";
import { TabBar } from "@/components/app/tab-bar";

export default function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-uct-bg text-uct-base-text">
      <AppHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-5 pt-5 pb-28">
        {children}
      </main>
      <TabBar />
    </div>
  );
}
