'use client';

import { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Download, FileSpreadsheet } from 'lucide-react';

type ReportCell = string | number;
type ReportRow = Record<string, ReportCell>;

export default function ReportsPage() {
  const [tab, setTab] = useState<'financial' | 'sales' | 'purchases' | 'inventory'>('financial');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stats, setStats] = useState<ReportRow | null>(null);
  const [monthly, setMonthly] = useState<ReportRow[]>([]);
  const [sales, setSales] = useState<ReportRow[]>([]);
  const [purchases, setPurchases] = useState<ReportRow[]>([]);
  const [products, setProducts] = useState<ReportRow[]>([]);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, monthlyRes, salesRes, purchasesRes, productsRes] = await Promise.all([
        api.getDashboardStats<ReportRow>(startDate || undefined, endDate || undefined),
        api.getMonthlyData(),
        api.getSalesInvoices<ReportRow>({ page: 1, page_size: 200 }),
        api.getPurchaseInvoices<ReportRow>({ page: 1, page_size: 200 }),
        api.getProducts<ReportRow>({ page: 1, page_size: 500 }),
      ]);
      setStats(statsRes ?? null);
      setMonthly(Array.isArray(monthlyRes) ? (monthlyRes as ReportRow[]) : []);
      setSales(Array.isArray(salesRes?.data) ? salesRes.data : []);
      setPurchases(Array.isArray(purchasesRes?.data) ? purchasesRes.data : []);
      setProducts(Array.isArray(productsRes?.data) ? productsRes.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void Promise.resolve().then(() => loadReports());
  }, [loadReports]);

  const getExportData = (): { title: string; headers: string[]; rows: (string | number)[][] } => {
    if (tab === 'sales') {
      return {
        title: 'Sales Report',
        headers: ['Invoice #', 'Date', 'Customer', 'Status', 'Total (ETB)'],
        rows: sales.map((s) => [
          s.invoice_number,
          String(s.invoice_date || '').slice(0, 10),
          s.customer_name || 'Walk-in',
          s.status,
          Number(s.grand_total || 0),
        ]),
      };
    }
    if (tab === 'purchases') {
      return {
        title: 'Purchases Report',
        headers: ['Invoice #', 'Date', 'Supplier', 'Status', 'Total (ETB)'],
        rows: purchases.map((p) => [
          p.invoice_number,
          String(p.invoice_date || '').slice(0, 10),
          p.supplier_name || '-',
          p.status,
          Number(p.grand_total || 0),
        ]),
      };
    }
    if (tab === 'inventory') {
      return {
        title: 'Inventory Valuation Report',
        headers: ['SKU', 'Product', 'Stock Qty', 'Min Level', 'Avg Cost (ETB)', 'Value (ETB)'],
        rows: products.map((p) => {
          const qty = Number(p.current_quantity || 0);
          const cost = Number(p.average_cost || 0);
          return [p.sku || '-', p.name, qty, Number(p.minimum_stock_level || 0), cost, qty * cost];
        }),
      };
    }
    return {
      title: 'Financial Summary Report',
      headers: ['Month', 'Sales (ETB)', 'Purchases (ETB)', 'Expenses (ETB)'],
      rows: monthly.map((m) => [
        m.month,
        Number(m.sales || 0),
        Number(m.purchases || 0),
        Number(m.expenses || 0),
      ]),
    };
  };

  const handleExportExcel = () => {
    const { title, headers, rows } = getExportData();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
    XLSX.writeFile(wb, `${title.toLowerCase().replace(/\s+/g, '-')}.xlsx`);
  };

  const handleExportPDF = () => {
    const { title, headers, rows } = getExportData();
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(title, 14, 16);
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 22,
    });
    doc.save(`${title.toLowerCase().replace(/\s+/g, '-')}.pdf`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics"
        title="Reports"
        description="Financial, sales, purchasing, and inventory reports with Excel & PDF export."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={handleExportExcel}>
              <FileSpreadsheet className="size-4" />
              Export Excel
            </Button>
            <Button size="sm" className="gap-2" onClick={handleExportPDF}>
              <Download className="size-4" />
              Export PDF
            </Button>
          </div>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="space-y-1">
            <Label htmlFor="rep_start">Start date</Label>
            <Input id="rep_start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rep_end">End date</Label>
            <Input id="rep_end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          {(startDate || endDate) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Clear dates
            </Button>
          )}
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="sales">Sales ({sales.length})</TabsTrigger>
          <TabsTrigger value="purchases">Purchases ({purchases.length})</TabsTrigger>
          <TabsTrigger value="inventory">Inventory ({products.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="financial" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total sales</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="num text-xl font-semibold">{Number(stats?.total_sales ?? 0).toLocaleString()} ETB</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Gross profit</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="num text-xl font-semibold">{Number(stats?.gross_profit ?? 0).toLocaleString()} ETB</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total expenses</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="num text-xl font-semibold">{Number(stats?.total_expenses ?? 0).toLocaleString()} ETB</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Operating profit</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="num text-xl font-semibold">{Number(stats?.operating_profit ?? 0).toLocaleString()} ETB</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Monthly breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Sales (ETB)</TableHead>
                    <TableHead className="text-right">Purchases (ETB)</TableHead>
                    <TableHead className="text-right">Expenses (ETB)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">Loading...</TableCell></TableRow>
                  ) : monthly.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">No monthly data yet.</TableCell></TableRow>
                  ) : (
                    monthly.map((m) => (
                      <TableRow key={m.month}>
                        <TableCell className="font-medium">{m.month}</TableCell>
                        <TableCell className="num text-right">{Number(m.sales || 0).toLocaleString()}</TableCell>
                        <TableCell className="num text-right">{Number(m.purchases || 0).toLocaleString()}</TableCell>
                        <TableCell className="num text-right">{Number(m.expenses || 0).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total (ETB)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">No sales invoices found.</TableCell></TableRow>
                  ) : (
                    sales.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="num font-medium">{s.invoice_number}</TableCell>
                        <TableCell>{String(s.invoice_date || '').slice(0, 10)}</TableCell>
                        <TableCell>{s.customer_name || 'Walk-in'}</TableCell>
                        <TableCell><Badge variant={s.status === 'confirmed' ? 'default' : 'secondary'}>{s.status}</Badge></TableCell>
                        <TableCell className="num text-right">{Number(s.grand_total || 0).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total (ETB)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchases.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">No purchase invoices found.</TableCell></TableRow>
                  ) : (
                    purchases.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="num font-medium">{p.invoice_number}</TableCell>
                        <TableCell>{String(p.invoice_date || '').slice(0, 10)}</TableCell>
                        <TableCell>{p.supplier_name || '-'}</TableCell>
                        <TableCell><Badge variant={p.status === 'confirmed' ? 'default' : 'secondary'}>{p.status}</Badge></TableCell>
                        <TableCell className="num text-right">{Number(p.grand_total || 0).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Avg Cost</TableHead>
                    <TableHead className="text-right">Valuation (ETB)</TableHead>
                    <TableHead>Health</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">No products found.</TableCell></TableRow>
                  ) : (
                    products.map((p) => {
                      const qty = Number(p.current_quantity || 0);
                      const min = Number(p.minimum_stock_level || 0);
                      const cost = Number(p.average_cost || 0);
                      const low = qty <= min;
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="num text-xs">{p.sku || '-'}</TableCell>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell className="num text-right">{qty}</TableCell>
                          <TableCell className="num text-right">{cost.toLocaleString()}</TableCell>
                          <TableCell className="num text-right font-medium">{(qty * cost).toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant={low ? 'destructive' : 'default'}>{low ? 'Low stock' : 'Healthy'}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
