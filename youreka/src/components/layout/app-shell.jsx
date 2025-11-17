'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  ChartPieIcon,
  Cog6ToothIcon,
  DocumentDuplicateIcon,
  HomeIcon,
  Squares2X2Icon,
  UserGroupIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { useDatabase } from "@/components/providers/database-provider";

const navItems = [
  { href: "/", label: "Dashboard", icon: HomeIcon },
  { href: "/journal", label: "Journal", icon: DocumentDuplicateIcon },
  { href: "/parties", label: "Party Management", icon: UserGroupIcon },
  { href: "/inventory", label: "Inventory", icon: Squares2X2Icon },
  { href: "/invoicing", label: "Invoicing", icon: ClipboardDocumentCheckIcon },
  { href: "/reports", label: "Reports", icon: ChartPieIcon },
  { href: "/settings", label: "Settings", icon: Cog6ToothIcon },
];

export function AppShell({ children }) {
  const pathname = usePathname();
  const { getReorderAlerts, getAgingReport } = useDatabase();

  const alerts = getReorderAlerts();
  const aging = getAgingReport();

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 lg:flex-row">
      <aside className="w-full border-b border-slate-800 bg-slate-900/80 backdrop-blur lg:h-screen lg:w-72 lg:border-b-0 lg:border-r">
        <div className="flex flex-col gap-6 p-6">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-emerald-400">
              Financial Command Center
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-white">
              YOUREKA <span className="text-emerald-300">by QUAZENTA</span>
            </h1>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Enterprise-grade accounting with offline-first resilience.
            </p>
          </div>
          <nav className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    "group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-white",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden rounded-2xl border border-slate-800 bg-slate-900/40 p-4 shadow-lg shadow-emerald-500/5 lg:block">
            <h2 className="text-sm font-semibold text-slate-300">
              Aging Snapshot
            </h2>
            <div className="mt-3 space-y-3 text-sm">
              {aging.map((bucket) => (
                <div key={bucket.label} className="flex items-center justify-between">
                  <span className="text-slate-400">{bucket.label}</span>
                  <span className="font-semibold text-white">
                    ₹{bucket.total.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-lg shadow-amber-500/10">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <DocumentTextIcon className="h-5 w-5" />
              Reorder Alerts
            </div>
            <div className="mt-3 space-y-2 text-xs text-amber-100/80">
              {alerts.length === 0 ? (
                <p>Optimal stock levels maintained.</p>
              ) : (
                alerts.slice(0, 4).map((alert) => (
                  <div key={alert.id} className="rounded-lg bg-amber-500/10 px-3 py-2">
                    <p className="font-medium">{alert.name}</p>
                    <p className="text-amber-200">
                      Stock: {alert.quantity} | Reorder at {alert.reorderPoint}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </aside>
      <main className="flex-1 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
