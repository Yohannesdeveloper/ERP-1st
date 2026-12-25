'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, FileText, Check, RotateCcw, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface SalesInvoiceItem {
  id: string;
  product_id: string;
  product?: { name: string } | null;
  quantity: string | number;
  unit_price: string | number;
  line_total: string | number;
}

interface SalesInvoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  customer: { name: string } | null;
  status: string;
  subtotal: string;
  tax_amount: string;
  grand_total: string;
  paid_amount: string;
  outstanding_balance: string;
  is_walk_in: boolean;
  items?: SalesInvoiceItem[];
}

export default function SalesInvoicesPage() {
  const { t } = useI18n();
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnInvoice, setReturnInvoice] = useState<SalesInvoice | null>(null);
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, string>>({});
  const [returnNotes, setReturnNotes] = useState('');
  const [returnError, setReturnError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const data = await api.getSalesInvoices<SalesInvoice>({ search, page: 1, page_size: 100 });
      setInvoices(data.data || []);
    } catch (error) {
      console.error('Failed to load sales invoices:', error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleConfirm = async (id: string) => {
    if (!confirm('Are you sure you want to confirm this sale? This will deduct inventory.')) return;

    try {
      await api.confirmSalesInvoice(id);
      loadData();
    } catch (err: unknown) {
      alert((err instanceof Error ? err.message : '') || 'Failed to confirm sale');
    }
  };

  const formatCurrency = (value: string) => {
    const num = parseFloat(value);
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
    }).format(num);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge>Confirmed</Badge>;
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading sales invoices...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('sales.title')}</h1>
          <p className="text-muted-foreground">{t('sales.subtitle')}</p>
        </div>
        <Button onClick={() => window.location.href = '/sales/new'}>
          <Plus className="mr-2 h-4 w-4" />
          New Sale
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
              <Input
                placeholder="Search invoices..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="h-12 w-12 text-muted-foreground/70" />
                      <p className="text-muted-foreground">No sales invoices found</p>
                      <Button variant="outline" onClick={() => window.location.href = '/sales/new'}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create your first sale
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                    <TableCell>{new Date(invoice.invoice_date).toLocaleDateString()}</TableCell>
                    <TableCell>{invoice.is_walk_in ? 'Walk-in' : (invoice.customer?.name || '-')}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell>{formatCurrency(invoice.grand_total)}</TableCell>
                    <TableCell>{formatCurrency(invoice.paid_amount)}</TableCell>
                    <TableCell className={parseFloat(invoice.outstanding_balance) > 0 ? 'text-destructive font-medium' : ''}>
                      {formatCurrency(invoice.outstanding_balance)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const [detail, settings] = await Promise.all([
                              api.getSalesInvoice<SalesInvoice>(invoice.id),
                              api.getCompanySettings().catch(() => null),
                            ]);
                            const doc = new jsPDF();
                            doc.setFontSize(15);
                            doc.text(settings?.name || 'Strata ERP', 14, 16);
                            doc.setFontSize(10);
                            doc.text(`Sales Invoice: ${detail.invoice_number}`, 14, 24);
                            doc.text(`Date: ${new Date(detail.invoice_date).toLocaleDateString()}`, 14, 30);
                            doc.text(`Customer: ${detail.is_walk_in ? 'Walk-in' : (detail.customer?.name || '-')}`, 14, 36);
                            autoTable(doc, {
                              startY: 42,
                              head: [['Product', 'Qty', 'Unit Price', 'Total']],
                              body: (detail.items || []).map((it) => [
                                it.product?.name || it.product_id,
                                it.quantity,
                                it.unit_price,
                                it.line_total,
                              ]),
                            });
                            const finalY = (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 90;
                            doc.text(`Grand Total: ${detail.grand_total} ETB`, 14, finalY + 10);
                            doc.text(`Paid: ${detail.paid_amount} ETB  |  Balance: ${detail.outstanding_balance} ETB`, 14, finalY + 16);
                            if (settings?.receipt_footer) {
                              doc.text(settings.receipt_footer, 14, finalY + 26);
                            }
                            doc.save(`${detail.invoice_number}.pdf`);
                          }}
                        >
                          <Download className="mr-1 h-4 w-4" />
                          PDF
                        </Button>
                        {invoice.status === 'draft' && (
                          <Button variant="ghost" size="sm" onClick={() => handleConfirm(invoice.id)}>
                            <Check className="mr-2 h-4 w-4" />
                            Confirm
                          </Button>
                        )}
                        {invoice.status === 'confirmed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              setReturnError('');
                              setReturnNotes('');
                              const detail = await api.getSalesInvoice<SalesInvoice>(invoice.id);
                              setReturnInvoice(detail);
                              const initQty: Record<string, string> = {};
                              (detail?.items || []).forEach((it) => {
                                initQty[it.id] = '0';
                              });
                              setReturnQtyMap(initQty);
                              setReturnOpen(true);
                            }}
                          >
                            <RotateCcw className="mr-1.5 h-4 w-4" />
                            Return
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Sales Return — {returnInvoice?.invoice_number}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setReturnError('');
              try {
                const items = (returnInvoice?.items || [])
                  .map((it) => ({
                    sales_invoice_item_id: it.id,
                    product_id: it.product_id,
                    quantity: parseFloat(returnQtyMap[it.id] || '0') || 0,
                    unit_price: parseFloat(String(it.unit_price || '0')) || 0,
                    is_resellable: true,
                  }))
                  .filter((it) => it.quantity > 0);
                if (!returnInvoice || !items.length) {
                  setReturnError('Enter a return quantity greater than 0 for at least one item.');
                  return;
                }
                await api.createSalesReturn({
                  sales_invoice_id: returnInvoice.id,
                  notes: returnNotes || null,
                  items,
                });
                setReturnOpen(false);
                loadData();
              } catch (err: unknown) {
                setReturnError(err instanceof Error ? err.message : 'Failed to process sales return');
              }
            }}
            className="space-y-4"
          >
            {returnError && (
              <Alert variant="destructive">
                <AlertDescription>{returnError}</AlertDescription>
              </Alert>
            )}
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {(returnInvoice?.items || []).map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.product?.name || it.product_id}</p>
                    <p className="text-xs text-muted-foreground">Sold qty: {it.quantity}</p>
                  </div>
                  <div className="w-24">
                    <Input
                      type="number"
                      min="0"
                      max={it.quantity}
                      step="0.01"
                      value={returnQtyMap[it.id] ?? '0'}
                      onChange={(e) => setReturnQtyMap((prev) => ({ ...prev, [it.id]: e.target.value }))}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sr_notes">Reason / Notes</Label>
              <Input id="sr_notes" value={returnNotes} onChange={(e) => setReturnNotes(e.target.value)} placeholder="Optional return reason" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReturnOpen(false)}>Cancel</Button>
              <Button type="submit">Process return</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
