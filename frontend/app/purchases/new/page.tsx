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

interface Supplier {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  purchase_cost: string;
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

export default function NewPurchaseInvoicePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData, clearDraft] = useFormDraft('purchase-invoice-new', {
    supplier_id: '',
    notes: '',
    items: [emptyItem()] as LineItem[],
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [suppliersRes, productsRes] = await Promise.allSettled([
          api.getSuppliers({ page: 1, page_size: 200 }),
          api.getProducts({ page: 1, page_size: 200 }),
        ]);
        if (suppliersRes.status === 'fulfilled') {
          setSuppliers(((suppliersRes.value as { data?: Supplier[] })?.data) || []);
        }
        if (productsRes.status === 'fulfilled') {
          setProducts(((productsRes.value as { data?: Product[] })?.data) || []);
        }
      } catch (err) {
        console.error('Failed to load purchase form data:', err);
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
      unit_price: product ? product.purchase_cost : '0',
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

    if (!formData.supplier_id) {
      setError('Please select a supplier.');
      return;
    }
    const validItems = formData.items.filter((item) => item.product_id && parseFloat(item.quantity) > 0);
    if (validItems.length === 0) {
      setError('Please add at least one product with a valid quantity.');
      return;
    }

    setSubmitting(true);
    try {
      await api.createPurchaseInvoice({
        supplier_id: formData.supplier_id,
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
      router.push('/purchases/invoices');
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to create purchase invoice');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading purchase form...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="icon" onClick={() => router.push('/purchases/invoices')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('purchases.new')}</h1>
          <p className="text-muted-foreground">{t('purchases.subtitle')}</p>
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
            <CardTitle>Supplier Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="supplier">Supplier *</Label>
              <select
                id="supplier"
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/45"
              >
                <option value="">
                  {suppliers.length === 0 ? 'No suppliers found (create one in Suppliers)' : 'Select supplier'}
                </option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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
                placeholder="Optional reference or delivery notes"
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
                  <TableHead>Unit Cost</TableHead>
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
                            {p.name} ({p.sku})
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
                <Button type="button" variant="outline" onClick={() => router.push('/purchases/invoices')}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? t('common.saving') : t('purchases.saveDraft')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
