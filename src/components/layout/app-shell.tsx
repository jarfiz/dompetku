"use client";

import {
  ArrowLeftRight,
  LayoutDashboard,
  Plus,
  Settings,
  Tags,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";

const NAV_ITEMS = [
  { href: "/", label: "Overview", mobileLabel: "Home", icon: LayoutDashboard },
  { href: "/wallets", label: "Wallets", mobileLabel: "Wallets", icon: Wallet },
  {
    href: "/categories",
    label: "Categories",
    mobileLabel: "Categories",
    icon: Tags,
  },
  {
    href: "/transactions",
    label: "Transactions",
    mobileLabel: "History",
    icon: ArrowLeftRight,
  },
];

function isNavItemActive(pathname: string, href: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLinks() {
  const pathname = usePathname();
  const sidebarItems = [
    ...NAV_ITEMS,
    { href: "/settings", label: "Settings", mobileLabel: "Settings", icon: Settings },
  ];

  return (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {sidebarItems.map((item) => {
        const Icon = item.icon;
        const isActive = isNavItemActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function BrandHeader() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-4 py-4">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <Wallet className="size-4" />
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold leading-none tracking-tight">
          DompetKu
        </span>
        <span className="mt-0.5 text-[11px] text-muted-foreground">
          Money Manager
        </span>
      </div>
    </Link>
  );
}

function MobileBottomNav({ onAddClick }: { onAddClick: () => void }) {
  const pathname = usePathname();
  const leftItems = NAV_ITEMS.slice(0, 2);
  const rightItems = NAV_ITEMS.slice(2);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {leftItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("size-5", active && "stroke-[2.25]")} />
              <span className="leading-none">{item.mobileLabel}</span>
            </Link>
          );
        })}

        {/* Raised Quick Add Transaction Action */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label="Add transaction"
            onClick={onAddClick}
            className="flex size-11 -translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="size-5 stroke-[2.5]" />
          </button>
        </div>

        {rightItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("size-5", active && "stroke-[2.25]")} />
              <span className="leading-none">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AppShell({
  userSlot,
  transactionDialogSlot,
  children,
}: {
  userSlot: React.ReactNode;
  transactionDialogSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  const openTransactionModal = useUIStore((s) => s.openTransactionModal);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="border-b border-sidebar-border">
          <BrandHeader />
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarLinks />
        </div>
        <div className="border-t border-sidebar-border p-4">
          <Button
            className="w-full gap-2"
            onClick={() => openTransactionModal()}
          >
            <Plus className="size-4" />
            Add Transaction
          </Button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2 md:hidden">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <Wallet className="size-3.5" />
              </div>
              <span className="text-sm font-semibold tracking-tight">
                DompetKu
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ExportExcelButton variant="dropdown" />
            <Button
              size="sm"
              className="hidden gap-1.5 md:inline-flex"
              onClick={() => openTransactionModal()}
            >
              <Plus className="size-4" />
              <span>Add Transaction</span>
            </Button>
            {userSlot}
          </div>
        </header>

        <main className="flex-1 px-3.5 pt-4 pb-24 sm:px-6 sm:py-6 md:pb-8 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <MobileBottomNav onAddClick={() => openTransactionModal()} />

      {transactionDialogSlot}
    </div>
  );
}
