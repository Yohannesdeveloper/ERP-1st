'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, FileText, Check } from 'lucide-react';

interface PurchaseInvoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  supplier: { name: string } | null;
  status: string;
  subtotal: string;
  tax_amount: string;
  grand_total: string;
  paid_amount: string;
  outstanding_balance: string;
}

export default function PurchaseInvoicesPage() {
  const { t } = useI18n();
  const [invoices, setInvoices] = useState<PurchaseInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadData();
  }, [search]);

  const loadData = async () => {
    try {
      const data = await api.getPurchaseInvoices({ search, page: 1, page_size: 100 });
      setInvoices(data.data || []);
    } catch (error) {
      console.error('Failed to load purchase invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id: string) => {
    if (!confirm('Are you sure you want to confirm this purchase? This will update inventory.')) return;

    try {
      await api.confirmPurchaseInvoice(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to confirm purchase');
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
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading purchase invoices...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('purchases.title')}</h1>
          <p className="text-muted-foreground">{t('purchases.subtitle')}</p>
        </div>
        <Button onClick={() => window.location.href = '/purchases/new'}>
          <Plus className="mr-2 h-4 w-4" />
          New Purchase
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
                <TableHead>Supplier</TableHead>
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
                      <p className="text-muted-foreground">No purchase invoices found</p>
                      <Button variant="outline" onClick={() => window.location.href = '/purchases/new'}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create your first purchase
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                    <TableCell>{new Date(invoice.invoice_date).toLocaleDateString()}</TableCell>
                    <TableCell>{invoice.supplier?.name || '-'}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell>{formatCurrency(invoice.grand_total)}</TableCell>
                    <TableCell>{formatCurrency(invoice.paid_amount)}</TableCell>
                    <TableCell className={parseFloat(invoice.outstanding_balance) > 0 ? 'text-destructive font-medium' : ''}>
                      {formatCurrency(invoice.outstanding_balance)}
                    </TableCell>
                    <TableCell className="text-right">
                      {invoice.status === 'draft' && (
                        <Button variant="ghost" size="sm" onClick={() => handleConfirm(invoice.id)}>
                          <Check className="mr-2 h-4 w-4" />
                          Confirm
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
