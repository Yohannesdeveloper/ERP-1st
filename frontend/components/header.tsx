"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { canAccessRoute } from "@/lib/rbac";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import {
  Bell,
  ChevronRight,
  Languages,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User,
} from "lucide-react";

const labelKeys: Record<string, TranslationKey> = {
  dashboard: "menu.dashboard",
  inventory: "menu.inventory",
  products: "menu.products",
  categories: "menu.categories",
  adjustments: "menu.adjustments",
  sales: "menu.sales",
  purchases: "menu.purchases",
  invoices: "menu.invoices",
  customers: "menu.customers",
  suppliers: "menu.suppliers",
  expenses: "menu.expenses",
  payments: "menu.payments",
  history: "menu.history",
  users: "menu.users",
  hr: "menu.hr",
  crm: "menu.crm",
  reports: "menu.reports",
  tasks: "menu.tasks",
  departments: "menu.departments",
  teams: "menu.teams",
  kpis: "menu.kpis",
  feedback: "menu.feedback",
  flags: "menu.flags",
  companies: "menu.companies",
  audit: "menu.audit",
  new: "menu.newInvoice",
};

const quickActions: Array<{ labelKey: TranslationKey; href: string }> = [
  { labelKey: "quick.newProduct", href: "/inventory/products" },
  { labelKey: "quick.addCustomer", href: "/customers" },
  { labelKey: "quick.addSupplier", href: "/suppliers" },
  { labelKey: "quick.recordExpense", href: "/expenses" },
];

export function Header({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { user, logout } = useAuth();
  const { lang, toggleLang, t } = useI18n();
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [alerts, setAlerts] = useState<Array<{ label: string; count: number; href: string }>>([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadAlerts = async () => {
      const next: Array<{ label: string; count: number; href: string }> = [];
      try {
        const low = await api.getLowStockProducts().catch(() => []);
        if (Array.isArray(low) && low.length > 0) {
          next.push({ label: `${low.length} low-stock product(s)`, count: low.length, href: "/inventory/products?filter=low" });
        }
        if (canAccessRoute(user.role?.name, "/flags")) {
          const flags = await api.getFlags().catch(() => []);
          const openFlags = Array.isArray(flags) ? flags.filter((f: { status?: string }) => f.status !== "resolved") : [];
          if (openFlags.length > 0) {
            next.push({ label: `${openFlags.length} open operational flag(s)`, count: openFlags.length, href: "/flags" });
          }
        }
        if (canAccessRoute(user.role?.name, "/crm")) {
          const approvals = await api.getCRMApprovals().catch(() => []);
          const pending = Array.isArray(approvals)
            ? approvals.filter((a: { status?: string }) => a.status === "pending")
            : [];
          if (pending.length > 0) {
            next.push({ label: `${pending.length} pending CRM approval(s)`, count: pending.length, href: "/crm" });
          }
        }
      } catch {
        // ignore alert polling failures
      }
      if (active) setAlerts(next);
    };
    loadAlerts();
    return () => {
      active = false;
    };
  }, [user, pathname]);

  useEffect(() => {
    const stored = window.localStorage.getItem("ledger-theme");
    const preferred = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", preferred);
    queueMicrotask(() => setDark(preferred));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("ledger-theme", next ? "dark" : "light");
  };

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => ({
    label: labelKeys[segment] ? t(labelKeys[segment]) : segment.replace(/-/g, " "),
    href: "/" + segments.slice(0, index + 1).join("/"),
    last: index === segments.length - 1,
  }));

  const getInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
    }
    if (user?.username) return user.username.substring(0, 2).toUpperCase();
    return "U";
  };

  return (
    <header className="relative z-30 flex h-[72px] shrink-0 items-center gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-xl sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Open navigation"
        className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
      >
        <Menu className="size-4" />
      </button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
        <Link href="/dashboard" className="hidden rounded px-1 py-0.5 text-muted-foreground transition-colors hover:text-foreground sm:block">
          {t("nav.workspace")}
        </Link>
        {crumbs.map((crumb) => (
          <span key={crumb.href} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-3.5 shrink-0 text-accent-dark" aria-hidden="true" />
            {crumb.last ? (
              <span className="truncate font-medium text-foreground" aria-current="page">
                {crumb.label}
              </span>
            ) : (
              <Link href={crumb.href} className="truncate text-muted-foreground transition-colors hover:text-foreground">
                {crumb.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("ledger:open-command"))}
          className="neu-inset-sm hidden h-9 items-center gap-2.5 rounded-xl px-3.5 text-[13px] text-muted-foreground transition-all duration-300 hover:text-foreground hover:scale-105 md:flex"
        >
          <Search className="size-3.5" aria-hidden="true" />
          <span className="w-32 text-left xl:w-48">{t("nav.search")}</span>
          <kbd className="num neu-btn rounded-md px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleLang}
          aria-label="Switch language"
          className="gap-1.5 text-xs font-medium"
        >
          <Languages className="size-3.5" aria-hidden="true" />
          <span>{lang === "en" ? "አማ" : "EN"}</span>
        </Button>

        <DropdownMenu>
          {quickActions.some((action) => canAccessRoute(user?.role?.name, action.href)) && (
            <>
              <DropdownMenuTrigger
                render={
                  <Button variant="default" size="sm" className="gap-1.5 shadow-sm">
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t("nav.new")}</span>
                  </Button>
                }
                aria-label={t("nav.quickCreate")}
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t("nav.quickCreate")}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {quickActions
                    .filter((action) => canAccessRoute(user?.role?.name, action.href))
                    .map((action) => (
                      <DropdownMenuItem key={action.href} render={<Link href={action.href} />}>
                        {t(action.labelKey)}
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </>
          )}
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          className="text-muted-foreground"
        >
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>

        <Popover>
          <PopoverTrigger
            render={<Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Notifications" />}
          >
            <Bell className="size-4" />
            {alerts.length > 0 && (
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive ring-2 ring-card" aria-hidden="true" />
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80">
            <PopoverHeader>
              <PopoverTitle className="text-base">{t("nav.notifications")}</PopoverTitle>
              <PopoverDescription>
                {alerts.length > 0 ? `${alerts.length} active alert group(s)` : t("nav.notificationsEmptyTitle")}
              </PopoverDescription>
            </PopoverHeader>
            {alerts.length > 0 ? (
              <div className="mt-2 space-y-2">
                {alerts.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2 text-xs font-medium hover:bg-muted/60"
                  >
                    <span>{item.label}</span>
                    <span className="num rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                      {item.count}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-1 neu-inset-sm rounded-xl p-3.5">
                <p className="text-[13px] font-semibold text-foreground">{t("nav.notificationsEmptyTitle")}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t("nav.notificationsEmptyBody")}
                </p>
              </div>
            )}
            <Link href="/dashboard" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">
              {t("nav.openDashboard")}
            </Link>
          </PopoverContent>
        </Popover>

        <div className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex items-center gap-2 neu-btn rounded-xl px-2 py-1.5 transition-shadow hover:text-foreground"
                aria-label="Account menu"
              />
            }
          >
            <Avatar className="size-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-[11px] font-semibold">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left text-[13px] font-medium leading-tight text-foreground xl:block">
              {user?.first_name || user?.username || "Account"}
              <span className="block text-[10px] font-normal text-muted-foreground">
                {user?.role?.name ?? "Workspace"}
              </span>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">
                    {user?.first_name} {user?.last_name}
                  </p>
                  <p className="text-xs text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/profile" />}>
              <User className="mr-2 size-4" aria-hidden="true" />
              {t("nav.profile")}
            </DropdownMenuItem>
            {canAccessRoute(user?.role?.name, "/settings") && (
              <DropdownMenuItem render={<Link href="/settings" />}>
                <Settings className="mr-2 size-4" aria-hidden="true" />
                {t("nav.settings")}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout}>
              <LogOut className="mr-2 size-4" aria-hidden="true" />
              {t("nav.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
