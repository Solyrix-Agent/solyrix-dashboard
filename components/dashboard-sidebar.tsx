"use client";

import { useAuth } from "@/lib/auth";
import {
  LogOut,
  CreditCard,
  Bot,
  Book,
  History,
  ChartPie,
  PhoneCall,
  Phone,
  Unplug,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";


export function DashboardSidebar() {
  const pathname = usePathname();
  const { logout } = useAuth();
  const [user, setUser] = useState<{ name: string; id: string } | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("authToken");
        if (!token) return;

        const response = await fetch(`${process.env.NEXT_PUBLIC_EXTERNAL_API_BASE}/getUser`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data);
        }
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchUser();
  }, []);

  const navItems = [
    {
      section: "MONITOR",
      items: [
        {
          title: "Analytics",
          href: "/dashboard/analytics",
          icon: ChartPie,
        },
        {
          title: "Call Logs",
          href: "/dashboard/call-logs",
          icon: History,
        }],
    },
    {
      section: "BUILD",
      items: [
        {
          title: "Knowledge Base",
          href: "/dashboard/knowledgebase",
          icon: Book,
        },
        {
          title: "Agent Builder",
          href: "/dashboard/workflow",
          icon: Bot,
        },
      ],
    },
    {
      section: "DEPLOY",
      items: [
        {
          title: "Batch Call",
          href: "/dashboard/batchcall",
          icon: Phone
        }
      ]
    },
    {
      section: "SETTINGS",
      items: [
        {
          title: "Sip Trunk",
          href: "/dashboard/siptrunk",
          icon: Unplug
        }
      ]
    }
  ];

  return (
    <aside className="flex flex-col bg-sidebar border-r border-sidebar-border z-30 transition-all duration-300 w-60">
      {/* ===== Workspace Header ===== */}
      <div className="flex items-center px-3 py-3 border-b border-sidebar-border justify-between">
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold truncate">Solyrix</span>
          <span className="text-xs text-muted-foreground truncate">{user ? `${user.name}'s Workspace` : "Pro Workspace"}</span>
        </div>
      </div>

      {/* ===== Navigation ===== */}
      <nav className="flex-1 flex flex-col gap-4 py-4">
        {navItems.map((group) => (
          <div key={group.section} className="space-y-1">
            <div className="px-3 text-[10px] font-semibold tracking-wider text-muted-foreground">
              {group.section}
            </div>

            {group.items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2  text-sm transition-colors duration-200 ${isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                    }`}
                  title={item.title}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </div>
        ))}

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground hover:bg-primary/10 hover:text-primary  transition-colors duration-200"
        >
          <LogOut className="w-3.5 h-3.5 text-red-500" />
          Logout
        </button>

        {/* Theme toggle removed */}
        <div className="px-3">
          {/* dark mode removed */}
        </div>
      </nav>

      {/* ===== Billing CTA Footer ===== */}
      <div className="border-t border-sidebar-border p-3">
        <Button className="w-full" size="default">
          <CreditCard className="w-3.5 h-3.5" />
          Manage Billing
        </Button>
      </div>
    </aside>
  );
}
