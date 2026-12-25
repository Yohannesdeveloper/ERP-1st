'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useFormDraft } from '@/lib/use-form-draft';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  selling_price: string;
  current_quantity: string;
}

interface LineItem {
  product_id: string;
  quantity: string;
  unit_price: string;
  discount_amount: string;
  tax_amount: string;
}

const emptyItem = (): LineItem => ({
  product_id: '',
  quantity: '1',
  unit_price: '0',
  discount_amount: '0',
  tax_amount: '0',
});

export default function NewSalesInvoicePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData, clearDraft] = useFormDraft('sales-invoice-new', {
    customer_id: '',
    is_walk_in: false,
    notes: '',
    items: [emptyItem()] as LineItem[],
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [customersRes, productsRes] = await Promise.allSettled([
          api.getCustomers({ page: 1, page_size: 200 }),
          api.getProducts({ page: 1, page_size: 200 }),
        ]);
        if (customersRes.status === 'fulfilled') {
          setCustomers(((customersRes.value as { data?: Customer[] })?.data) || []);
        }
        if (productsRes.status === 'fulfilled') {
          setProducts(((productsRes.value as { data?: Product[] })?.data) || []);
        }
      } catch (err) {
        console.error('Failed to load sales form data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const updateItem = (index: number, patch: Partial<LineItem>) => {
    setFormData((prev) => {
      const next = [...prev.items];
      next[index] = { ...next[index], ...patch };
      return { ...prev, items: next };
    });
  };

  const handleProductChange = (index: number, productId: string) => {
    const product = products.find((p) => p.id === productId);
    updateItem(index, {
      product_id: productId,
      unit_price: product ? product.selling_price : '0',
    });
  };

  const addItem = () => {
    setFormData((prev) => ({ ...prev, items: [...prev.items, emptyItem()] }));
  };

  const removeItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== index) : [emptyItem()],
    }));
  };

  const calcLineTotal = (item: LineItem) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unit_price) || 0;
    const disc = parseFloat(item.discount_amount) || 0;
    const tax = parseFloat(item.tax_amount) || 0;
    return qty * price - disc + tax;
  };

  const grandTotal = formData.items.reduce((sum, item) => sum + calcLineTotal(item), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.is_walk_in && !formData.customer_id) {
      setError('Please select a customer or mark as walk-in.');
      return;
    }
    const validItems = formData.items.filter((item) => item.product_id && parseFloat(item.quantity) > 0);
    if (validItems.length === 0) {
      setError('Please add at least one product with a valid quantity.');
      return;
    }

    setSubmitting(true);
    try {
      await api.createSalesInvoice({
        customer_id: formData.is_walk_in ? null : formData.customer_id,
        is_walk_in: formData.is_walk_in,
        notes: formData.notes,
        items: validItems.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity || '1',
          unit_price: item.unit_price || '0',
          discount_amount: item.discount_amount || '0',
          tax_amount: item.tax_amount || '0',
        })),
      });
      clearDraft();
      router.push('/sales/invoices');
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to create sales invoice');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading sales form...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="icon" onClick={() => router.push('/sales/invoices')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('sales.new')}</h1>
          <p className="text-muted-foreground">{t('sales.subtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="customer">Customer</Label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={formData.is_walk_in}
                    onChange={(e) => setFormData({ ...formData, is_walk_in: e.target.checked })}
                  />
                  Walk-in customer
                </label>
              </div>
              <select
                id="customer"
                disabled={formData.is_walk_in}
                value={formData.customer_id}
                onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/45 disabled:cursor-not-allowed disabled:opacity-55"
              >
                <option value="">
                  {formData.is_walk_in
                    ? 'Walk-in customer'
                    : customers.length === 0
                      ? 'No customers found (create one in Customers)'
                      : 'Select customer'}
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Optional invoice notes"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t('invoices.lineItems')}</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t('invoices.addItem')}
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[220px]">Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Tax</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {formData.items.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <select
                        value={item.product_id}
                        onChange={(e) => handleProductChange(idx, e.target.value)}
                        className="neu-inset flex h-9 w-full min-w-[200px] rounded-lg px-3 py-1.5 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/45"
                      >
                        <option value="">
                          {products.length === 0 ? 'No products found' : 'Select product'}
                        </option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku}) - Stock: {p.current_quantity}
                          </option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="min-w-[85px]"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        className="min-w-[95px]"
                        value={item.unit_price}
                        onChange={(e) => updateItem(idx, { unit_price: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        className="min-w-[85px]"
                        value={item.discount_amount}
                        onChange={(e) => updateItem(idx, { discount_amount: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        className="min-w-[85px]"
                        value={item.tax_amount}
                        onChange={(e) => updateItem(idx, { tax_amount: e.target.value })}
                      />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {calcLineTotal(item).toFixed(2)} ETB
                    </TableCell>
                    <TableCell className="text-right">
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(idx)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <div className="text-lg font-semibold">
                {t('invoices.grandTotal')}: {grandTotal.toFixed(2)} ETB
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => router.push('/sales/invoices')}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? t('common.saving') : t('sales.saveDraft')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
