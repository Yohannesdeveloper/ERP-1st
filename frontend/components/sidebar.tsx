"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Box,
  Building2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CreditCard,
  DollarSign,
  FileText,
  Flag,
  History,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  PanelLeftClose,
  Search,
  ShieldCheck,
  Tags,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/rbac";
import { useI18n, type TranslationKey } from "@/lib/i18n";

type NavItem = { name: string; labelKey: TranslationKey; href: string; icon: typeof Box };
type NavGroup = { name: string; labelKey: TranslationKey; icon: typeof Box; children: NavItem[] };

const navigation: (NavItem | NavGroup)[] = [
  { name: "Dashboard", labelKey: "menu.dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    name: "Inventory",
    labelKey: "menu.inventory",
    icon: Box,
    children: [
      { name: "Products", labelKey: "menu.products", href: "/inventory/products", icon: Package },
      { name: "Categories", labelKey: "menu.categories", href: "/inventory/categories", icon: Tags },
      { name: "Stock adjustments", labelKey: "menu.adjustments", href: "/inventory/adjustments", icon: History },
      { name: "Low stock watch", labelKey: "menu.lowStock", href: "/inventory/products?filter=low", icon: AlertTriangle },
    ],
  },
  {
    name: "Sales",
    labelKey: "menu.sales",
    icon: CreditCard,
    children: [{ name: "Invoices", labelKey: "menu.invoices", href: "/sales/invoices", icon: FileText }],
  },
  {
    name: "Purchases",
    labelKey: "menu.purchases",
    icon: Truck,
    children: [{ name: "Invoices", labelKey: "menu.invoices", href: "/purchases/invoices", icon: FileText }],
  },
  { name: "Customers", labelKey: "menu.customers", href: "/customers", icon: Users },
  { name: "Suppliers", labelKey: "menu.suppliers", href: "/suppliers", icon: Truck },
  { name: "Expenses", labelKey: "menu.expenses", href: "/expenses", icon: CreditCard },
  {
    name: "Payments",
    labelKey: "menu.payments",
    icon: DollarSign,
    children: [{ name: "History", labelKey: "menu.history", href: "/payments/history", icon: History }],
  },
  { name: "TaskHive", labelKey: "menu.tasks", href: "/tasks", icon: CheckSquare },
  { name: "Departments", labelKey: "menu.departments", href: "/departments", icon: Building2 },
  { name: "Teams", labelKey: "menu.teams", href: "/teams", icon: UsersRound },
  { name: "KPIs", labelKey: "menu.kpis", href: "/kpis", icon: TrendingUp },
  { name: "Feedback", labelKey: "menu.feedback", href: "/feedback", icon: MessageSquare },
  { name: "Flags", labelKey: "menu.flags", href: "/flags", icon: Flag },
  { name: "CRM", labelKey: "menu.crm", href: "/crm", icon: Target },
  { name: "Reports", labelKey: "menu.reports", href: "/reports", icon: BarChart3 },
  { name: "HR", labelKey: "menu.hr", href: "/hr", icon: UserCheck },
  { name: "Companies", labelKey: "menu.companies", href: "/companies", icon: Building2 },
  { name: "Audit Log", labelKey: "menu.audit", href: "/audit", icon: History },
  { name: "Users & Roles", labelKey: "menu.users", href: "/users", icon: ShieldCheck },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useI18n();
  const roleName = user?.role?.name;

  const visibleNavigation = navigation
    .map((item) => {
      if ("children" in item) {
        const children = item.children.filter((child) => canAccessRoute(roleName, child.href));
        return children.length > 0 ? { ...item, children } : null;
      }
      return canAccessRoute(roleName, item.href) ? item : null;
    })
    .filter((item): item is NavItem | NavGroup => item !== null);

  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    const activeGroup = navigation.find(
      (item): item is NavGroup => "children" in item && item.children.some((child) => pathname === child.href)
    );
    return new Set(activeGroup ? [activeGroup.name] : ["Inventory"]);
  });

  const toggleSection = (name: string) => {
    setOpenSections((previous) => {
      const next = new Set(previous);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const navContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <>
        <div className={cn("flex h-[72px] shrink-0 items-center border-b border-border/60", isCollapsed ? "justify-center px-2" : "gap-3 px-4")}>
          <div className="neu-accent flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Layers className="size-5" strokeWidth={2.1} aria-hidden="true" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="neu-emboss truncate font-heading text-[19px] leading-tight font-semibold text-foreground">
                {t("brand.name")}
              </p>
              <p className="text-[10px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                {t("brand.subtitle")}
              </p>
            </div>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {!isCollapsed && (
          <div className="px-3 pt-3">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                window.dispatchEvent(new Event("ledger:open-command"));
              }}
              className="neu-inset-sm flex h-9 w-full items-center gap-2.5 rounded-xl px-3.5 text-[13px] text-foreground/75 transition-shadow hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span className="flex-1 text-left">{t("nav.search")}</span>
              <kbd className="num neu-inset-sm rounded-md px-1.5 py-0.5 text-[10px]">⌘K</kbd>
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Main navigation">
          {visibleNavigation.map((item) => {
            if ("children" in item) {
              const isOpen = openSections.has(item.name) || isCollapsed;
              const hasActiveChild = item.children.some((child) => pathname === child.href);

              return (
                <div key={item.name}>
                  <button
                    type="button"
                    title={isCollapsed ? item.name : undefined}
                    aria-expanded={isOpen}
                    onClick={() => !isCollapsed && toggleSection(item.name)}
                    className={cn(
                      "flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-[13px] transition-all duration-300",
                      isCollapsed ? "justify-center" : "gap-2.5",
                      hasActiveChild
                        ? "font-semibold text-foreground"
                        : "font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground hover:scale-105"
                    )}
                  >
                    <span className={cn("flex items-center gap-2.5", hasActiveChild && "text-primary")}>
                      <item.icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      {!isCollapsed && <span>{t(item.labelKey)}</span>}
                    </span>
                    {!isCollapsed &&
                      (openSections.has(item.name) ? (
                        <ChevronDown className="size-3.5 opacity-60" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
                      ))}
                  </button>

                  {isOpen && (
                    <div className={cn("mt-1 space-y-0.5", isCollapsed ? "" : "ml-4 border-l border-border/60 pl-2.5")}>
                      {item.children.map((child) => {
                        const isActive = pathname === child.href;
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            title={isCollapsed ? child.name : undefined}
                            onClick={onCloseMobile}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "group relative flex items-center rounded-lg py-1.5 text-[12.5px] transition-colors",
                              isCollapsed ? "justify-center" : "gap-2.5 px-2.5",
                              isActive
                                ? "neu-inset-sm font-semibold text-foreground"
                                : "text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-foreground"
                            )}
                          >
                            {isActive && <span className="absolute -left-px top-1 bottom-1 w-0.5 rounded-full bg-accent-dark" aria-hidden="true" />}
                            <child.icon className={cn("size-3.5 shrink-0", isActive ? "text-primary" : "opacity-70")} aria-hidden="true" />
                            {!isCollapsed && <span className="truncate">{t(child.labelKey)}</span>}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.name : undefined}
                onClick={onCloseMobile}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative flex h-9 items-center rounded-xl text-[13px] transition-all duration-300",
                  isCollapsed ? "justify-center" : "gap-2.5 px-2.5",
                  isActive
                    ? "neu-inset-sm font-semibold text-foreground"
                    : "font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground hover:scale-105"
                )}
              >
                {isActive && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-accent-dark" aria-hidden="true" />}
                <item.icon className={cn("size-4 shrink-0", isActive ? "text-primary" : "opacity-80")} strokeWidth={1.8} aria-hidden="true" />
                {!isCollapsed && <span className="truncate">{t(item.labelKey)}</span>}
              </Link>
            );
          })}
        </nav>

        <div className={cn("shrink-0 border-t border-border/60 p-3", isCollapsed && "px-2")}>
          <div className={cn("neu-inset-sm rounded-xl", isCollapsed ? "p-2" : "p-3")}>
            <div className="flex items-center gap-2">
              <span className="relative inline-flex size-2 shrink-0 rounded-full bg-success text-success">
                <span className="status-dot absolute inset-0" aria-hidden="true" />
              </span>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-foreground">Systems nominal</p>
                  <p className="num mt-0.5 text-[10px] text-muted-foreground">STRATA · ONLINE</p>
                </div>
              )}
            </div>
          </div>
          {!isCollapsed && (
            <div className="mt-3 flex items-center justify-between px-1 text-[10px] text-muted-foreground/80">
              <span>Strata v2.4</span>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="size-3" aria-hidden="true" />
                {t("nav.collapse")}
              </button>
            </div>
          )}
          {isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="mt-2 flex w-full items-center justify-center rounded-md py-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground hover:scale-105"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "neu-panel relative hidden shrink-0 flex-col border-r border-border/60 text-sidebar-foreground shadow-[inset_-1px_0_0_var(--border)] transition-[width] duration-300 lg:flex",
          collapsed ? "w-[72px]" : "w-[252px]"
        )}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-[#232a3d]/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="neu-panel absolute inset-y-0 left-0 flex w-[274px] flex-col border-r border-border/60 shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
