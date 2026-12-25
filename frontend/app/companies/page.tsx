'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus } from 'lucide-react';

interface CompanyRow {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  default_currency: string;
  invoice_prefix: string;
  created_at: string;
}

export default function CompaniesPage() {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', default_currency: 'ETB', invoice_prefix: 'INV' });

  const loadData = async () => {
    try {
      setError('');
      setCompanies(await api.getCompanies<CompanyRow>());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load companies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCompany({
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        default_currency: form.default_currency,
        invoice_prefix: form.invoice_prefix,
      });
      setDialogOpen(false);
      setForm({ name: '', email: '', phone: '', default_currency: 'ETB', invoice_prefix: 'INV' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create company');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Companies"
        description="Manage registered client companies and branches across your ERP."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Add Company</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>Register company</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="space-y-1"><Label htmlFor="c_name">Company name</Label><Input id="c_name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label htmlFor="c_email">Email</Label><Input id="c_email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} /></div>
                  <div className="space-y-1"><Label htmlFor="c_phone">Phone</Label><Input id="c_phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} /></div>
                  <div className="space-y-1"><Label htmlFor="c_curr">Currency</Label><Input id="c_curr" value={form.default_currency} onChange={(e) => setForm((p) => ({ ...p, default_currency: e.target.value }))} /></div>
                  <div className="space-y-1"><Label htmlFor="c_pref">Invoice prefix</Label><Input id="c_pref" value={form.invoice_prefix} onChange={(e) => setForm((p) => ({ ...p, invoice_prefix: e.target.value }))} /></div>
                </div>
                <div className="flex justify-end"><Button type="submit">Create</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <Card>
        <CardHeader><CardTitle>Registered Companies ({companies.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead>Prefix</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Workspace</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Loading...</TableCell></TableRow>
              ) : companies.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No companies found.</TableCell></TableRow>
              ) : (
                companies.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-xs">{c.email || '-'}</TableCell>
                    <TableCell className="text-xs">{c.phone || '-'}</TableCell>
                    <TableCell><Badge variant="outline">{c.default_currency}</Badge></TableCell>
                    <TableCell className="num text-xs">{c.invoice_prefix}</TableCell>
                    <TableCell className="text-xs">{new Date(c.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      {user?.company_id === c.id ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await api.switchCompany(c.id);
                            const freshUser = await api.me();
                            localStorage.setItem('erp_user', JSON.stringify(freshUser));
                            window.location.href = '/dashboard';
                          }}
                        >
                          Switch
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
