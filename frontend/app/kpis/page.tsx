'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2 } from 'lucide-react';

interface KpiRow {
  id: string;
  title: string;
  owner_name?: string | null;
  department_name?: string | null;
  period: string;
  target_value: number | string;
  current_value: number | string;
  metric_unit: string;
  status: string;
}

interface DepartmentOption {
  id: string;
  name: string;
}

export default function KPIsPage() {
  const [kpis, setKpis] = useState<KpiRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    department_id: '',
    metric_unit: '%',
    target_value: '100',
    current_value: '0',
    period: 'monthly',
    owner_name: '',
    status: 'on_track',
  });

  const loadData = async () => {
    try {
      setError('');
      const [kpisRes, deptsRes] = await Promise.all([api.getKPIs<KpiRow>(), api.getDepartments<DepartmentOption>()]);
      setKpis(kpisRes);
      setDepartments(deptsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load KPIs');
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
      await api.createKPI({
        title: form.title,
        department_id: form.department_id || null,
        metric_unit: form.metric_unit,
        target_value: parseFloat(form.target_value || '100') || 100,
        current_value: parseFloat(form.current_value || '0') || 0,
        period: form.period,
        owner_name: form.owner_name || null,
        status: form.status,
      });
      setDialogOpen(false);
      setForm({ title: '', department_id: '', metric_unit: '%', target_value: '100', current_value: '0', period: 'monthly', owner_name: '', status: 'on_track' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create KPI');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Performance"
        title="KPIs"
        description="Track company and department key performance indicators against targets."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Add KPI</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>Create KPI</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="space-y-1"><Label htmlFor="k_title">KPI Title</Label><Input id="k_title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="k_dept">Department</Label>
                    <select id="k_dept" value={form.department_id} onChange={(e) => setForm((p) => ({ ...p, department_id: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Company-wide</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="k_period">Period</Label>
                    <select id="k_period" value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label htmlFor="k_target">Target</Label><Input id="k_target" type="number" step="0.01" value={form.target_value} onChange={(e) => setForm((p) => ({ ...p, target_value: e.target.value }))} required /></div>
                  <div className="space-y-1"><Label htmlFor="k_curr">Current</Label><Input id="k_curr" type="number" step="0.01" value={form.current_value} onChange={(e) => setForm((p) => ({ ...p, current_value: e.target.value }))} required /></div>
                  <div className="space-y-1"><Label htmlFor="k_unit">Unit</Label><Input id="k_unit" value={form.metric_unit} onChange={(e) => setForm((p) => ({ ...p, metric_unit: e.target.value }))} placeholder="%, ETB, deals" /></div>
                  <div className="space-y-1"><Label htmlFor="k_owner">Owner</Label><Input id="k_owner" value={form.owner_name} onChange={(e) => setForm((p) => ({ ...p, owner_name: e.target.value }))} /></div>
                </div>
                <div className="flex justify-end"><Button type="submit">Create KPI</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TOTAL KPIS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{kpis.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">ON TRACK / ACHIEVED</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{kpis.filter((k) => k.status === 'on_track' || k.status === 'achieved').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">AT RISK</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold text-destructive">{kpis.filter((k) => k.status === 'at_risk').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>KPI</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Loading KPIs...</TableCell></TableRow>
              ) : kpis.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No KPIs configured yet.</TableCell></TableRow>
              ) : (
                kpis.map((k) => {
                  const target = Number(k.target_value || 1);
                  const current = Number(k.current_value || 0);
                  const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
                  return (
                    <TableRow key={k.id}>
                      <TableCell><div className="font-medium">{k.title}</div>{k.owner_name && <div className="text-xs text-muted-foreground">Owner: {k.owner_name}</div>}</TableCell>
                      <TableCell className="text-xs">{k.department_name || 'Company-wide'}</TableCell>
                      <TableCell className="capitalize text-xs">{k.period}</TableCell>
                      <TableCell className="w-48">
                        <div className="flex justify-between text-xs"><span className="num">{current} / {target} {k.metric_unit}</span><span className="num">{pct}%</span></div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                      </TableCell>
                      <TableCell>
                        <select
                          value={k.status}
                          onChange={async (e) => {
                            await api.updateKPIProgress(k.id, { current_value: current, status: e.target.value });
                            loadData();
                          }}
                          className="h-7 rounded border border-input bg-background px-2 text-xs capitalize"
                        >
                          <option value="on_track">on track</option>
                          <option value="at_risk">at risk</option>
                          <option value="achieved">achieved</option>
                        </select>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={async () => { await api.deleteKPI(k.id); loadData(); }}><Trash2 className="size-4 text-destructive" /></Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
