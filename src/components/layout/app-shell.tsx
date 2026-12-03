"use client";

import {
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Plus,
  Tags,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/wallets", label: "Wallets", icon: Wallet },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
];

function SidebarLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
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

export function AppShell({
  userSlot,
  transactionDialogSlot,
  children,
}: {
  userSlot: React.ReactNode;
  transactionDialogSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { isMobileNavOpen, setMobileNavOpen, openTransactionModal } =
    useUIStore();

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
          <div className="flex items-center gap-3">
            <Sheet open={isMobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="border-b border-border p-0">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <BrandHeader />
                </SheetHeader>
                <SidebarLinks onNavigate={() => setMobileNavOpen(false)} />
                <div className="mt-auto border-t border-border p-4">
                  <Button
                    className="w-full gap-2"
                    onClick={() => {
                      setMobileNavOpen(false);
                      openTransactionModal();
                    }}
                  >
                    <Plus className="size-4" />
                    Add Transaction
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <span className="text-sm font-semibold tracking-tight md:hidden">
              DompetKu
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ExportExcelButton variant="dropdown" />
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => openTransactionModal()}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add Transaction</span>
              <span className="sm:hidden">Add</span>
            </Button>
            {userSlot}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {transactionDialogSlot}
    </div>
  );
}
