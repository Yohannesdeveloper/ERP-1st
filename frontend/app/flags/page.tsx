'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2 } from 'lucide-react';

interface FlagRow {
  id: string;
  title: string;
  description?: string | null;
  module: string;
  severity: string;
  status: string;
}

export default function FlagsPage() {
  const [flags, setFlags] = useState<FlagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: '', severity: 'medium', module: 'operations', description: '' });

  const loadData = async () => {
    try {
      setError('');
      setFlags(await api.getFlags<FlagRow>());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load flags');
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
      await api.createFlag({
        title: form.title,
        severity: form.severity,
        module: form.module,
        description: form.description || null,
      });
      setDialogOpen(false);
      setForm({ title: '', severity: 'medium', module: 'operations', description: '' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create flag');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Risk & Escalations"
        title="Flags"
        description="Raise and resolve operational flags, blockers, and compliance alerts."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Raise Flag</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>Raise operational flag</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="space-y-1"><Label htmlFor="fl_title">Title</Label><Input id="fl_title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="fl_sev">Severity</Label>
                    <select id="fl_sev" value={form.severity} onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fl_mod">Module</Label>
                    <select id="fl_mod" value={form.module} onChange={(e) => setForm((p) => ({ ...p, module: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="operations">Operations</option>
                      <option value="inventory">Inventory</option>
                      <option value="sales">Sales</option>
                      <option value="finance">Finance</option>
                      <option value="hr">HR</option>
                      <option value="crm">CRM</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1"><Label htmlFor="fl_desc">Description</Label><Textarea id="fl_desc" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} /></div>
                <div className="flex justify-end"><Button type="submit">Raise Flag</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">OPEN FLAGS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{flags.filter((f) => f.status === 'open').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">CRITICAL / HIGH</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold text-destructive">{flags.filter((f) => f.severity === 'critical' || f.severity === 'high').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">RESOLVED</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{flags.filter((f) => f.status === 'resolved').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flag</TableHead>
                <TableHead>Module</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">Loading...</TableCell></TableRow>
              ) : flags.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No flags raised.</TableCell></TableRow>
              ) : (
                flags.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell><div className="font-medium">{f.title}</div>{f.description && <div className="text-xs text-muted-foreground">{f.description}</div>}</TableCell>
                    <TableCell className="capitalize text-xs">{f.module}</TableCell>
                    <TableCell><Badge variant={f.severity === 'critical' || f.severity === 'high' ? 'destructive' : 'secondary'} className="capitalize">{f.severity}</Badge></TableCell>
                    <TableCell>
                      <select
                        value={f.status}
                        onChange={async (e) => { await api.updateFlagStatus(f.id, e.target.value); loadData(); }}
                        className="h-7 rounded border border-input bg-background px-2 text-xs capitalize"
                      >
                        <option value="open">open</option>
                        <option value="investigating">investigating</option>
                        <option value="resolved">resolved</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={async () => { await api.deleteFlag(f.id); loadData(); }}><Trash2 className="size-4 text-destructive" /></Button>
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
