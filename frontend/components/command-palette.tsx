"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Box,
  Building2,
  CheckSquare,
  CreditCard,
  DollarSign,
  FileText,
  Flag,
  History,
  LayoutDashboard,
  MessageSquare,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/rbac";
import { useI18n, type TranslationKey } from "@/lib/i18n";

type Command = { label: string; labelKey: TranslationKey; group: string; href: string; icon: LucideIcon; hint?: string };

const commands: Command[] = [
  { label: "Dashboard", labelKey: "menu.dashboard", group: "Navigate", href: "/dashboard", icon: LayoutDashboard, hint: "Overview" },
  { label: "Products", labelKey: "menu.products", group: "Navigate", href: "/inventory/products", icon: Package, hint: "Inventory" },
  { label: "Categories", labelKey: "menu.categories", group: "Navigate", href: "/inventory/categories", icon: Tags, hint: "Inventory" },
  { label: "Stock adjustments", labelKey: "menu.adjustments", group: "Navigate", href: "/inventory/adjustments", icon: Box, hint: "Inventory" },
  { label: "Sales invoices", labelKey: "sales.title", group: "Navigate", href: "/sales/invoices", icon: FileText, hint: "Sales" },
  { label: "Purchase invoices", labelKey: "purchases.title", group: "Navigate", href: "/purchases/invoices", icon: ShoppingCart, hint: "Purchases" },
  { label: "Customers", labelKey: "menu.customers", group: "Navigate", href: "/customers", icon: Users, hint: "People" },
  { label: "Suppliers", labelKey: "menu.suppliers", group: "Navigate", href: "/suppliers", icon: Truck, hint: "People" },
  { label: "Expenses", labelKey: "menu.expenses", group: "Navigate", href: "/expenses", icon: CreditCard, hint: "Finance" },
  { label: "Payment history", labelKey: "payments.title", group: "Navigate", href: "/payments/history", icon: DollarSign, hint: "Finance" },
  { label: "CRM", labelKey: "menu.crm", group: "Navigate", href: "/crm", icon: Target, hint: "Sales" },
  { label: "TaskHive", labelKey: "menu.tasks", group: "Navigate", href: "/tasks", icon: CheckSquare, hint: "Operations" },
  { label: "Departments", labelKey: "menu.departments", group: "Navigate", href: "/departments", icon: Building2, hint: "Org" },
  { label: "Teams", labelKey: "menu.teams", group: "Navigate", href: "/teams", icon: UsersRound, hint: "Org" },
  { label: "KPIs", labelKey: "menu.kpis", group: "Navigate", href: "/kpis", icon: TrendingUp, hint: "Performance" },
  { label: "Feedback", labelKey: "menu.feedback", group: "Navigate", href: "/feedback", icon: MessageSquare, hint: "People" },
  { label: "Flags", labelKey: "menu.flags", group: "Navigate", href: "/flags", icon: Flag, hint: "Operations" },
  { label: "Reports", labelKey: "menu.reports", group: "Navigate", href: "/reports", icon: BarChart3, hint: "Analytics" },
  { label: "HR", labelKey: "menu.hr", group: "Navigate", href: "/hr", icon: UserCheck, hint: "People" },
  { label: "Users & Roles", labelKey: "menu.users", group: "Navigate", href: "/users", icon: ShieldCheck, hint: "Admin" },
  { label: "Companies", labelKey: "menu.companies", group: "Navigate", href: "/companies", icon: Building2, hint: "Admin" },
  { label: "Audit Log", labelKey: "menu.audit", group: "Navigate", href: "/audit", icon: History, hint: "Admin" },
];

export function CommandPalette() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const roleName = user?.role?.name;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => {
          const next = !value;
          if (next) {
            setQuery("");
            setActive(0);
          }
          return next;
        });
      }
      if (event.key === "Escape") setOpen(false);
    };
    const onOpen = () => {
      setQuery("");
      setActive(0);
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("ledger:open-command", onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("ledger:open-command", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const allowed = commands.filter((command) => canAccessRoute(roleName, command.href));
    const q = query.trim().toLowerCase();
    if (!q) return allowed;
    return allowed.filter((command) =>
      `${command.label} ${t(command.labelKey)} ${command.group} ${command.hint ?? ""}`.toLowerCase().includes(q)
    );
  }, [query, roleName, t]);

  const select = (command: Command) => {
    setOpen(false);
    router.push(command.href);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Close command palette"
        className="absolute inset-0 cursor-default bg-[#232a3d]/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="enter relative w-full max-w-xl overflow-hidden neu-raised rounded-3xl"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((value) => (results.length ? (value + 1) % results.length : 0));
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((value) => (results.length ? (value - 1 + results.length) % results.length : 0));
          }
          if (event.key === "Enter" && results[active]) {
            event.preventDefault();
            select(results[active]);
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-border/80 px-4">
          <Search className="size-4 text-accent-dark dark:text-accent-light" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder="Search screens and actions…"
            aria-label="Search screens and actions"
            className="h-14 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
          />
          <kbd className="num hidden neu-inset-sm rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
            ESC
          </kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-2">
          <p className="panel-kicker px-2 py-2">{query ? "Matches" : "Jump to"}</p>
          {results.map((command, index) => (
            <button
              key={command.href}
              type="button"
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => select(command)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-300",
                index === active ? "neu-pressed font-semibold text-foreground" : "text-foreground hover:bg-secondary/60 hover:scale-102"
              )}
            >
              <command.icon className="size-4 shrink-0 opacity-80" aria-hidden="true" />
              <span className="font-medium">{t(command.labelKey)}</span>
              <span className={cn("ml-auto text-xs", index === active ? "text-accent-dark" : "text-muted-foreground")}>
                {command.hint}
              </span>
              <ArrowRight className="size-3.5 opacity-60" aria-hidden="true" />
            </button>
          ))}
          {results.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matching screens.</p>
          )}
        </div>
        <div className="flex items-center gap-4 border-t border-border/80 bg-muted/40 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><kbd className="num neu-inset-sm rounded px-1">↑</kbd><kbd className="num neu-inset-sm rounded px-1">↓</kbd> navigate</span>
          <span className="flex items-center gap-1.5"><kbd className="num neu-inset-sm rounded px-1">↵</kbd> open</span>
          <span className="ml-auto">Strata command bar</span>
        </div>
      </div>
    </div>
  );
}
