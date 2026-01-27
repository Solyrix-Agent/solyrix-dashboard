import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import type { ReactNode } from "react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-transparent overflow-hidden">
        <DashboardSidebar />
        <main className="flex-1 flex flex-col items-start justify-start p-8 transition-all duration-300 app-scrollable min-h-0 overflow-y-auto max-h-screen">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}