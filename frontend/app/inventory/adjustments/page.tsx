'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useFormDraft } from '@/lib/use-form-draft';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, History } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Product {
  id: string;
  name: string;
  sku: string;
  current_quantity: string;
}

type MovementRow = {
  id: string;
  created_at: string;
  movement_type?: string;
  quantity: string | number;
  quantity_after: string | number;
  notes?: string | null;
};

export default function StockAdjustmentsPage() {
  const { t } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData, clearDraft] = useFormDraft('stock-adjustment', {
    product_id: '',
    adjustment_type: 'increase',
    quantity: '',
    reason: '',
  });

  const loadProducts = async () => {
    try {
      const data = await api.getProducts<Product>({ page: 1, page_size: 1000 });
      setProducts(data.data || []);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => loadProducts());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await api.adjustStock(formData.product_id, {
        adjustment_type: formData.adjustment_type,
        quantity: parseFloat(formData.quantity),
        reason: formData.reason,
      });
      setDialogOpen(false);
      resetForm();
      loadProducts();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to adjust stock');
    }
  };

  const resetForm = () => {
    clearDraft();
    setError('');
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading products...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('adjustments.title')}</h1>
          <p className="text-muted-foreground">{t('adjustments.subtitle')}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setError('');
        }}>
          <DialogTrigger render={<Button onClick={() => setDialogOpen(true)} />}>
            <Plus className="mr-2 h-4 w-4" />
            {t('adjustments.new')}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('adjustments.dialogTitle')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="product">Product *</Label>
                <Select value={formData.product_id || null} onValueChange={(value) => setFormData({ ...formData, product_id: value ?? '' })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} ({product.sku}) - Current: {product.current_quantity}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjustment_type">Adjustment Type *</Label>
                <Select value={formData.adjustment_type} onValueChange={(value) => setFormData({ ...formData, adjustment_type: value ?? 'increase' })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="increase">Increase Stock</SelectItem>
                    <SelectItem value="decrease">Decrease Stock</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason *</Label>
                <Input
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="e.g., Damaged goods, Stock count, etc."
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Adjust Stock
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Stock Movement History</CardTitle>
          <div className="w-full sm:w-72">
            <select
              aria-label="Select product for stock movements"
              value={selectedProductId}
              onChange={async (e) => {
                const pid = e.target.value;
                setSelectedProductId(pid);
                if (!pid) {
                  setMovements([]);
                  return;
                }
                setLoadingMovements(true);
                try {
                  const res = await api.getStockMovements<MovementRow>(pid, 1, 50);
                  setMovements(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? (res as MovementRow[]) : []);
                } catch {
                  setMovements([]);
                } finally {
                  setLoadingMovements(false);
                }
              }}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Select a product...</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {!selectedProductId ? (
            <div className="flex flex-col items-center justify-center py-12">
              <History className="h-12 w-12 text-muted-foreground/70 mb-4" />
              <p className="text-muted-foreground">Select a product to view its stock movement history</p>
            </div>
          ) : loadingMovements ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading movements...</p>
          ) : movements.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No stock movements recorded for this product.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Balance After</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="text-xs">{new Date(m.created_at).toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{String(m.movement_type || '').replace('_', ' ')}</Badge>
                    </TableCell>
                    <TableCell className="num text-right font-medium">{m.quantity}</TableCell>
                    <TableCell className="num text-right">{m.quantity_after}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{m.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
