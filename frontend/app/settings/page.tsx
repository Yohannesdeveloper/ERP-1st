'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';

interface CompanySettingsForm {
  name: string;
  email: string;
  phone: string;
  address: string;
  tin_number: string;
  default_currency: string;
  default_tax_rate: string;
  invoice_prefix: string;
  receipt_footer: string;
  date_format: string;
  timezone: string;
  language: string;
}

const emptyForm: CompanySettingsForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  tin_number: '',
  default_currency: 'ETB',
  default_tax_rate: '0',
  invoice_prefix: 'INV',
  receipt_footer: '',
  date_format: 'DD/MM/YYYY',
  timezone: 'Africa/Addis_Ababa',
  language: 'en',
};

export default function SettingsPage() {
  const [form, setForm] = useState<CompanySettingsForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await api.getCompanySettings();
        if (!active || !data) return;
        setForm({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          tin_number: data.tin_number || '',
          default_currency: data.default_currency || 'ETB',
          default_tax_rate: String(data.default_tax_rate ?? '0'),
          invoice_prefix: data.invoice_prefix || 'INV',
          receipt_footer: data.receipt_footer || '',
          date_format: data.date_format || 'DD/MM/YYYY',
          timezone: data.timezone || 'Africa/Addis_Ababa',
          language: data.language || 'en',
        });
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load company settings');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const update = (field: keyof CompanySettingsForm) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await api.updateCompanySettings({
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        address: form.address || null,
        tin_number: form.tin_number || null,
        default_currency: form.default_currency,
        default_tax_rate: parseFloat(form.default_tax_rate || '0') || 0,
        invoice_prefix: form.invoice_prefix,
        receipt_footer: form.receipt_footer || null,
        date_format: form.date_format,
        timezone: form.timezone,
        language: form.language,
      });
      setSuccess('Company settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Settings"
        description="Configure company profile, currency, tax rate, and invoice defaults."
      />

      <Card>
        <CardHeader>
          <CardTitle>Company preferences</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-sm text-muted-foreground">Loading settings...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {success && (
              <Alert>
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Company name</Label>
                <Input id="name" value={form.name} onChange={update('name')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tin_number">TIN number</Label>
                <Input id="tin_number" value={form.tin_number} onChange={update('tin_number')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={update('email')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={update('phone')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={update('address')} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="default_currency">Default currency</Label>
                <Input id="default_currency" value={form.default_currency} onChange={update('default_currency')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="default_tax_rate">Default tax rate (%)</Label>
                <Input
                  id="default_tax_rate"
                  type="number"
                  step="0.01"
                  value={form.default_tax_rate}
                  onChange={update('default_tax_rate')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invoice_prefix">Invoice prefix</Label>
                <Input id="invoice_prefix" value={form.invoice_prefix} onChange={update('invoice_prefix')} required />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="date_format">Date format</Label>
                <Input id="date_format" value={form.date_format} onChange={update('date_format')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timezone">Timezone</Label>
                <Input id="timezone" value={form.timezone} onChange={update('timezone')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="language">Language</Label>
                <Input id="language" value={form.language} onChange={update('language')} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receipt_footer">Receipt footer</Label>
              <Textarea id="receipt_footer" rows={3} value={form.receipt_footer} onChange={update('receipt_footer')} />
            </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
                  Save settings
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
