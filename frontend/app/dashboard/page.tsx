"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/rbac";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/metric-card";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  DollarSign,
  Flag,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DashboardStats {
  today_sales: string;
  total_sales: string;
  total_purchases: string;
  total_expenses: string;
  gross_profit: string;
  operating_profit: string;
  customer_outstanding: string;
  supplier_outstanding: string;
  total_products: number;
  inventory_value: string;
  low_stock_count: number;
}

interface RecentTransaction {
  id: string;
  type: string;
  number: string;
  date: string;
  amount: string;
  status: string;
  entity: string;
}

interface BestSellingProduct {
  product_id: string;
  product_name: string;
  quantity: string;
  revenue: string;
}

interface MonthlyData {
  month: string;
  sales: string;
  purchases?: string;
  expenses: string;
}

const money = (value: string | number) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const number = (value: string | number) =>
  new Intl.NumberFormat("en-ET", { maximumFractionDigits: 0 }).format(Number(value) || 0);

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="neu-raised rounded-xl px-3.5 py-2.5 text-xs shadow-lift">
      <p className="panel-kicker mb-1.5">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full" style={{ background: entry.color }} aria-hidden="true" />
            {entry.name}
          </span>
          <span className="num font-medium text-foreground">{money(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

function Panel({
  title,
  kicker,
  action,
  children,
  className = "",
}: {
  title: string;
  kicker?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`neu flex flex-col overflow-hidden rounded-2xl ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-muted/35 px-5 py-3.5">
        <div>
          {kicker && <p className="panel-kicker">{kicker}</p>}
          <h2 className="mt-0.5 text-[15px] leading-tight font-semibold text-foreground">{title}</h2>
        </div>
        {action}
      </div>
      <div className="flex-1 px-5 py-4">{children}</div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="Loading dashboard">
      <div className="space-y-3">
        <div className="shimmer h-3 w-28 rounded" />
        <div className="shimmer h-9 w-72 rounded" />
        <div className="shimmer h-3 w-96 max-w-full rounded" />
      </div>
      <div className="grid gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="neu h-36 rounded-2xl p-4">
            <div className="shimmer h-3 w-24 rounded" />
            <div className="shimmer mt-5 h-7 w-40 rounded" />
            <div className="shimmer mt-6 h-3 w-20 rounded" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="neu h-80 rounded-2xl p-5"><div className="shimmer h-full w-full rounded-lg" /></div>
        <div className="neu h-80 rounded-2xl p-5"><div className="shimmer h-full w-full rounded-lg" /></div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const showCRM = canAccessRoute(user?.role?.name, "/crm");
  const showHR = canAccessRoute(user?.role?.name, "/hr");
  const showKPIs = canAccessRoute(user?.role?.name, "/kpis");
  const showFlags = canAccessRoute(user?.role?.name, "/flags");

  const [period, setPeriod] = useState<"all" | "month" | "30d" | "quarter" | "year">("all");
  const [refreshTick, setRefreshTick] = useState(0);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [transactions, setTransactions] = useState<RecentTransaction[]>([]);
  const [bestSelling, setBestSelling] = useState<BestSellingProduct[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [crmLeads, setCrmLeads] = useState<Record<string, unknown>[]>([]);
  const [employees, setEmployees] = useState<Record<string, unknown>[]>([]);
  const [attendance, setAttendance] = useState<Record<string, unknown>[]>([]);
  const [kpis, setKpis] = useState<Record<string, unknown>[]>([]);
  const [flags, setFlags] = useState<Record<string, unknown>[]>([]);
  const [feedbackList, setFeedbackList] = useState<Record<string, unknown>[]>([]);
  const [crmSummary, setCrmSummary] = useState<{
    total_leads: number;
    open_leads: number;
    won_leads: number;
    conversion_rate: number;
    pipeline_value: string | number;
    won_value: string | number;
    pending_follow_ups: number;
    overdue_follow_ups?: number;
    pending_approvals: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const dateRange = useMemo(() => {
    const now = new Date();
    const toISO = (d: Date) => d.toISOString().slice(0, 10);
    if (period === "month") {
      return { start: toISO(new Date(now.getFullYear(), now.getMonth(), 1)), end: toISO(now) };
    }
    if (period === "30d") {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      return { start: toISO(d), end: toISO(now) };
    }
    if (period === "quarter") {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      return { start: toISO(new Date(now.getFullYear(), qMonth, 1)), end: toISO(now) };
    }
    if (period === "year") {
      return { start: toISO(new Date(now.getFullYear(), 0, 1)), end: toISO(now) };
    }
    return { start: undefined, end: undefined };
  }, [period]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [
          statsData,
          transactionsData,
          bestSellingData,
          monthlyResponse,
          crmData,
          crmLeadsData,
          empData,
          attData,
          kpiData,
          flagData,
          fbData,
        ] = await Promise.all([
          api.getDashboardStats<DashboardStats>(dateRange.start, dateRange.end),
          api.getRecentTransactions(10),
          api.getBestSellingProducts(dateRange.start, dateRange.end, 5),
          api.getMonthlyData(),
          showCRM ? api.getCRMSummary().catch(() => null) : Promise.resolve(null),
          showCRM ? api.getCRMLeads().catch(() => []) : Promise.resolve([]),
          showHR ? api.getEmployees().catch(() => []) : Promise.resolve([]),
          showHR ? api.getAttendance().catch(() => []) : Promise.resolve([]),
          showKPIs ? api.getKPIs().catch(() => []) : Promise.resolve([]),
          showFlags ? api.getFlags().catch(() => []) : Promise.resolve([]),
          api.getFeedback().catch(() => []),
        ]);
        if (!active) return;
        setStats(statsData ?? null);
        setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
        setBestSelling(Array.isArray(bestSellingData) ? bestSellingData : []);
        setMonthlyData(Array.isArray(monthlyResponse) ? monthlyResponse : []);
        setCrmSummary((crmData as Parameters<typeof setCrmSummary>[0]) ?? null);
        setCrmLeads(Array.isArray(crmLeadsData) ? crmLeadsData : []);
        setEmployees(Array.isArray(empData) ? empData : []);
        setAttendance(Array.isArray(attData) ? attData : []);
        setKpis(Array.isArray(kpiData) ? kpiData : []);
        setFlags(Array.isArray(flagData) ? flagData : []);
        setFeedbackList(Array.isArray(fbData) ? fbData : []);
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [showCRM, showHR, showKPIs, showFlags, dateRange.start, dateRange.end, refreshTick]);

  const chartData = useMemo(
    () =>
      monthlyData.map((item) => ({
        month: item.month,
        sales: Number(item.sales) || 0,
        purchases: Number(item.purchases) || 0,
        expenses: Number(item.expenses) || 0,
      })),
    [monthlyData]
  );

  const financialResultsData = useMemo(
    () => [
      { metric: "Sales", amount: Number(stats?.total_sales ?? 0) },
      { metric: "Purchases", amount: Number(stats?.total_purchases ?? 0) },
      { metric: "Expenses", amount: Number(stats?.total_expenses ?? 0) },
      { metric: "Gross Profit", amount: Number(stats?.gross_profit ?? 0) },
      { metric: "Net Profit", amount: Number(stats?.operating_profit ?? 0) },
    ],
    [stats]
  );

  const crmStageData = useMemo(() => {
    const stages = ["new", "contacted", "qualified", "proposal", "won", "lost"];
    return stages.map((stage) => {
      const items = crmLeads.filter((l) => l.stage === stage);
      return {
        stage: stage.charAt(0).toUpperCase() + stage.slice(1),
        leads: items.length,
        value: items.reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0),
      };
    });
  }, [crmLeads]);

  if (loading) return <DashboardSkeleton />;

  const salesSeries = chartData.map((item) => item.sales);
  const expenseSeries = chartData.map((item) => item.expenses);
  const netPosition =
    Number(stats?.total_sales ?? 0) -
    Number(stats?.total_purchases ?? 0) -
    Number(stats?.total_expenses ?? 0);
  const totalRevenue = Number(stats?.total_sales ?? 0);
  const grossProfit = Number(stats?.gross_profit ?? 0);
  const margin = totalRevenue ? (grossProfit / totalRevenue) * 100 : 0;
  const maxRevenue = Math.max(...bestSelling.map((item) => Number(item.revenue) || 0), 1);

  const txIcon = (type: string) => {
    const value = type.toLowerCase();
    if (value.includes("sale")) return ShoppingCart;
    if (value.includes("purchase")) return Truck;
    if (value.includes("expense")) return CreditCard;
    return DollarSign;
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("dashboard.title")}
        description={t("dashboard.subtitle")}
        actions={
          <>
            <select
              aria-label="Dashboard period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as typeof period)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
            >
              <option value="all">All time</option>
              <option value="month">This month</option>
              <option value="30d">Last 30 days</option>
              <option value="quarter">This quarter</option>
              <option value="year">This year</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => setRefreshTick((t) => t + 1)} className="gap-1.5">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/sales/invoices" />}>
              View invoices
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/inventory/products" />}>
              <Plus className="size-3.5" aria-hidden="true" />
              Add product
            </Button>
          </>
        }
      />

      {/* The day's headline */}
      <section className="enter grid gap-4 xl:grid-cols-[1.45fr_1fr_1fr]" style={{ "--enter-delay": "60ms" } as React.CSSProperties}>
        <div className="neu-rainbow relative overflow-hidden rounded-3xl p-6 text-white shadow-lift sm:p-7 neu-hover-glow">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border border-white/20" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-6 -top-14 size-72 rounded-full border border-white/12" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-white/80 uppercase">Today&apos;s sales</p>
              <span className="num rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">LIVE</span>
            </div>
            <p className="num mt-5 text-[clamp(2.2rem,4vw,3.4rem)] leading-none font-semibold text-white">
              {money(stats?.today_sales ?? 0)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2 py-1 font-semibold text-white">
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                Posted today
              </span>
              <span className="h-3 w-px bg-white/20" aria-hidden="true" />
              <span>{number(transactions.filter((item) => item.type.toLowerCase().includes("sale")).length)} recent entries</span>
            </div>
            <div className="mt-6 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" aria-hidden="true" />
            <Link href="/sales/invoices" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white hover:underline">
              Open sales register <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <MetricCard
          label="Gross profit"
          value={money(grossProfit)}
          icon={TrendingUp}
          tone="rainbow"
          delta={`${margin.toFixed(1)}%`}
          deltaLabel="of revenue"
          className="enter"
        />
        <MetricCard
          label="Net position"
          value={money(netPosition)}
          icon={DollarSign}
          tone={netPosition < 0 ? "red" : "accent"}
          footnote="Sales less purchases & expenses"
          className="enter"
        />
      </section>

      {/* Supporting metrics */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
        <MetricCard
          label="Total sales"
          value={money(stats?.total_sales ?? 0)}
          icon={ShoppingCart}
          tone="green"
          sparkline={salesSeries}
          className="enter"
        />
        <MetricCard
          label="Purchases"
          value={money(stats?.total_purchases ?? 0)}
          icon={Truck}
          tone="rainbow"
          className="enter"
        />
        <MetricCard
          label="Operating profit"
          value={money(stats?.operating_profit ?? 0)}
          icon={TrendingUp}
          tone="green"
          sparkline={expenseSeries}
          className="enter"
        />
        <MetricCard
          label="Expenses"
          value={money(stats?.total_expenses ?? 0)}
          icon={CreditCard}
          tone="red"
          className="enter"
        />
      </section>

      {/* Trend + inventory health */}
      <section className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Panel
          title="Sales against expenses"
          kicker="Monthly movement"
          action={
            <div className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" aria-hidden="true" /> Sales</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gradient-to-r from-accent to-warning" aria-hidden="true" /> Expenses</span>
            </div>
          }
          className="enter"
        >
          <div className="h-[264px] w-full">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 12, right: 6, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} dy={8} />
                  <YAxis
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--accent)", strokeDasharray: "3 4" }} />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="Sales"
                    stroke="var(--chart-1)"
                    strokeWidth={2.2}
                    fill="url(#salesFill)"
                    dot={false}
                    activeDot={{ r: 4, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                    activeDot={{ r: 4, fill: "var(--chart-2)", stroke: "var(--card)", strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No monthly data yet.</div>
            )}
          </div>
        </Panel>

        <Panel
          title="Inventory health"
          kicker="Stock watch"
          action={
            <span className={`num rounded-md px-2 py-1 text-[11px] font-semibold ${Number(stats?.low_stock_count) > 0 ? "bg-warning/12 text-warning" : "bg-success/12 text-success"}`}>
              {number(stats?.low_stock_count ?? 0)} low
            </span>
          }
          className="enter"
        >
          <div className="flex h-full flex-col justify-between gap-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="neu-inset-sm rounded-xl p-3.5">
                <p className="text-[11px] text-muted-foreground">Products</p>
                <p className="num mt-1.5 text-xl font-medium text-foreground">{number(stats?.total_products ?? 0)}</p>
              </div>
              <div className="neu-inset-sm rounded-xl p-3.5">
                <p className="text-[11px] text-muted-foreground">Stock value</p>
                <p className="num mt-1.5 text-xl font-medium text-foreground">{money(stats?.inventory_value ?? 0)}</p>
              </div>
            </div>
            <div className="neu-inset-sm rounded-xl border border-warning/20 bg-warning/[0.07] p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                <div>
                  <p className="text-[13px] font-semibold text-foreground">
                    {Number(stats?.low_stock_count) > 0 ? "Reorder attention needed" : "Stock levels look healthy"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {Number(stats?.low_stock_count) > 0
                      ? `${number(stats?.low_stock_count ?? 0)} products are at or below their reorder point.`
                      : "No products have crossed their reorder point."}
                  </p>
                </div>
              </div>
            </div>
            <Link href="/inventory/products" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline">
              Review products <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </section>

      {/* Registers */}
      <section className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Recent transactions"
          kicker="The moving ledger"
          action={<Link href="/sales/invoices" className="text-xs font-semibold text-primary hover:underline">All entries</Link>}
          className="enter"
        >
          <ul className="-mx-1 divide-y divide-border/80">
            {transactions.map((transaction) => {
              const Icon = txIcon(transaction.type);
              return (
                <li key={transaction.id} className="flex items-center gap-3 px-1 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-muted-foreground">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="num truncate text-[13px] font-semibold text-foreground">{transaction.number}</p>
                    <p className="truncate text-xs text-muted-foreground">{transaction.entity}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-[13px] font-medium text-foreground">{money(transaction.amount)}</p>
                    <StatusPill status={transaction.status || transaction.type} className="mt-1" />
                  </div>
                </li>
              );
            })}
            {transactions.length === 0 && (
              <li className="py-10 text-center text-sm text-muted-foreground">No transactions recorded yet.</li>
            )}
          </ul>
        </Panel>

        <Panel
          title="Best selling products"
          kicker="Revenue leaders"
          action={<Link href="/inventory/products" className="text-xs font-semibold text-primary hover:underline">View catalogue</Link>}
          className="enter"
        >
          <ul className="space-y-3">
            {bestSelling.map((product, index) => {
              const revenue = Number(product.revenue) || 0;
              return (
                <li key={product.product_id} className="group">
                  <div className="flex items-baseline gap-3">
                    <span className="num w-4 shrink-0 text-[11px] text-accent-dark dark:text-accent-light">{String(index + 1).padStart(2, "0")}</span>
                    <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">{product.product_name}</p>
                    <span className="num shrink-0 text-[13px] font-medium text-foreground">{money(revenue)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <span className="w-4" aria-hidden="true" />
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
                        style={{ width: `${(revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                    <span className="num w-16 shrink-0 text-right text-[10px] text-muted-foreground">{number(product.quantity)} units</span>
                  </div>
                </li>
              );
            })}
            {bestSelling.length === 0 && (
              <li className="py-10 text-center text-sm text-muted-foreground">No sales data yet. Your first invoice will appear here.</li>
            )}
          </ul>
        </Panel>
      </section>

      {/* Balances footer */}
      <section className="enter grid gap-3 sm:grid-cols-2" aria-label="Outstanding balances">
        <div className="neu flex items-center justify-between gap-4 rounded-2xl px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Users className="size-4" aria-hidden="true" /></span>
            <div>
              <p className="text-[12px] font-medium text-foreground">Customer outstanding</p>
              <p className="text-[11px] text-muted-foreground">Money owed to you</p>
            </div>
          </div>
          <div className="text-right">
            <p className="num text-lg font-medium text-foreground">{money(stats?.customer_outstanding ?? 0)}</p>
            <ArrowDownRight className="ml-auto size-3 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>
        <div className="neu flex items-center justify-between gap-4 rounded-2xl px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent/15 text-accent-dark dark:text-accent-light"><Package className="size-4" aria-hidden="true" /></span>
            <div>
              <p className="text-[12px] font-medium text-foreground">Supplier outstanding</p>
              <p className="text-[11px] text-muted-foreground">Money you owe</p>
            </div>
          </div>
          <p className="num text-lg font-medium text-foreground">{money(stats?.supplier_outstanding ?? 0)}</p>
        </div>
      </section>

      {/* Operations Executive Overview & Risks */}
      <section className="enter grid gap-4 xl:grid-cols-[1.65fr_1fr]" aria-label="Operations executive overview">
        <Panel title="Executive operations" kicker="People, KPIs &amp; attendance">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="neu-inset-sm rounded-xl p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Employees</span>
                <Users className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">{employees.length}</p>
              <p className="text-[11px] text-muted-foreground">
                {employees.filter((e) => e.status === "active").length} active
              </p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>KPI score</span>
                <TrendingUp className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">
                {kpis.length
                  ? `${Math.round(
                      kpis.reduce((acc, k) => {
                        const tVal = Number(k.target_value || 1);
                        const cVal = Number(k.current_value || 0);
                        return acc + Math.min(100, (cVal / tVal) * 100);
                      }, 0) / kpis.length
                    )}%`
                  : "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">{kpis.length} tracked KPIs</p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Attendance score</span>
                <UserCheck className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">
                {attendance.length
                  ? `${Math.round(
                      (attendance.filter((a) => a.status === "present").length / attendance.length) * 100
                    )}%`
                  : "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {attendance.filter((a) => a.status === "absent").length} absent ·{" "}
                {attendance.filter((a) => a.status === "late").length} late
              </p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Open flags</span>
                <Flag className="size-3.5 text-destructive" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">
                {flags.filter((f) => f.status !== "resolved").length}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {flags.filter((f) => f.status !== "resolved" && (f.severity === "critical" || f.severity === "high")).length} critical/high
              </p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5 sm:col-span-2 lg:col-span-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Feedback responses</span>
                <MessageSquare className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">{feedbackList.length}</p>
              <p className="text-[11px] text-muted-foreground">
                {feedbackList.filter((f) => f.status === "open").length} open for review
              </p>
            </div>
          </div>
        </Panel>

        <Panel
          title="Operating risks"
          kicker="Attention needed"
          action={<Link href="/flags" className="text-xs font-semibold text-primary hover:underline">Open flags</Link>}
        >
          <ul className="space-y-2.5 text-xs">
            <li className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-medium text-foreground">
                <Flag className="size-3.5 text-destructive" aria-hidden="true" />
                Critical / high open flags
              </span>
              <span className="num font-semibold text-destructive">
                {flags.filter((f) => f.status !== "resolved" && (f.severity === "critical" || f.severity === "high")).length}
              </span>
            </li>
            <li className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-medium text-foreground">
                <AlertTriangle className="size-3.5 text-warning" aria-hidden="true" />
                Low-stock products
              </span>
              <span className="num font-semibold">{stats?.low_stock_count ?? 0}</span>
            </li>
            {showCRM && (
              <li className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5">
                <span className="flex items-center gap-2 font-medium text-foreground">
                  <Target className="size-3.5 text-primary" aria-hidden="true" />
                  Overdue CRM follow-ups
                </span>
                <span className="num font-semibold">{crmSummary?.overdue_follow_ups ?? 0}</span>
              </li>
            )}
          </ul>
        </Panel>
      </section>

      {/* Results graphs */}
      <section className="enter grid gap-4 xl:grid-cols-2" aria-label="Results analytics">
        <Panel title="Financial results" kicker="Totals &amp; profit">
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialResultsData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="metric" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="amount" name="Amount" fill="var(--chart-1)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Monthly comparison" kicker="Sales vs Purchases vs Expenses">
          <div className="h-[240px] w-full">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="sales" name="Sales" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="purchases" name="Purchases" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Monthly bars will appear once invoices or expenses are posted.
              </div>
            )}
          </div>
        </Panel>
      </section>

      {showCRM && (
        <Panel
          title="CRM Pipeline"
          kicker="Leads & follow-ups"
          action={<Link href="/crm" className="text-xs font-semibold text-primary hover:underline">Open CRM</Link>}
          className="enter"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="neu-inset-sm rounded-xl p-3.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Open leads</span>
                <Target className="size-3.5 text-primary" aria-hidden="true" />
              </div>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">{crmSummary?.open_leads ?? 0}</p>
              <p className="text-[11px] text-muted-foreground">{crmSummary?.total_leads ?? 0} total</p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <p className="text-xs text-muted-foreground">Pipeline value</p>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">{money(crmSummary?.pipeline_value ?? 0)}</p>
              <p className="text-[11px] text-muted-foreground">Active deals</p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <p className="text-xs text-muted-foreground">Won &amp; conversion</p>
              <p className="num mt-1.5 text-xl font-semibold text-success">{money(crmSummary?.won_value ?? 0)}</p>
              <p className="text-[11px] text-muted-foreground">
                {crmSummary?.won_leads ?? 0} won · {Number(crmSummary?.conversion_rate ?? 0).toFixed(1)}% rate
              </p>
            </div>
            <div className="neu-inset-sm rounded-xl p-3.5">
              <p className="text-xs text-muted-foreground">Follow-ups &amp; approvals</p>
              <p className="num mt-1.5 text-xl font-semibold text-foreground">
                {crmSummary?.pending_follow_ups ?? 0} / {crmSummary?.pending_approvals ?? 0}
              </p>
              <p className="text-[11px] text-muted-foreground">Pending tasks / approvals</p>
            </div>
          </div>

          <div className="mt-5 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crmStageData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="stage" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="leads" name="Leads" fill="var(--chart-1)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}
    </div>
  );
}
