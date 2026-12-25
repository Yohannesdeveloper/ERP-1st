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
import { Edit, Plus, Search, Trash2 } from 'lucide-react';

interface DepartmentRow {
  id: string;
  name: string;
  code?: string | null;
  manager_name?: string | null;
  description?: string | null;
  is_active: boolean;
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [form, setForm] = useState({ name: '', code: '', manager_name: '', description: '', is_active: true });

  const loadData = async () => {
    try {
      setError('');
      setDepartments(await api.getDepartments<DepartmentRow>());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        code: form.code || null,
        manager_name: form.manager_name || null,
        description: form.description || null,
        is_active: form.is_active,
      };
      if (editing) {
        await api.updateDepartment(editing.id, payload);
      } else {
        await api.createDepartment(payload);
      }
      setDialogOpen(false);
      setEditing(null);
      setForm({ name: '', code: '', manager_name: '', description: '', is_active: true });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save department');
    }
  };

  const filtered = departments.filter((d) =>
    [d.name, d.code, d.manager_name, d.description].some((v) => String(v || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization Structure"
        title="Departments"
        description="Organize company departments, department heads, and operational scopes."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setEditing(null); setForm({ name: '', code: '', manager_name: '', description: '', is_active: true }); } }}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Add Department</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>{editing ? 'Edit department' : 'Add department'}</DialogTitle></DialogHeader>
              <form onSubmit={handleSave} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label htmlFor="d_name">Name</Label><Input id="d_name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></div>
                  <div className="space-y-1"><Label htmlFor="d_code">Code</Label><Input id="d_code" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. OPS" /></div>
                </div>
                <div className="space-y-1"><Label htmlFor="d_mgr">Department head</Label><Input id="d_mgr" value={form.manager_name} onChange={(e) => setForm((p) => ({ ...p, manager_name: e.target.value }))} /></div>
                <div className="space-y-1"><Label htmlFor="d_desc">Description</Label><Textarea id="d_desc" rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} /></div>
                {editing && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
                    Active department
                  </label>
                )}
                <div className="flex justify-end"><Button type="submit">{editing ? 'Update' : 'Create'}</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TOTAL DEPARTMENTS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{departments.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">ACTIVE</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{departments.filter((d) => d.is_active).length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">INACTIVE</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{departments.filter((d) => !d.is_active).length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input placeholder="Search departments..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Head</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No departments yet.</TableCell></TableRow>
              ) : (
                filtered.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="num text-xs">{d.code || '-'}</TableCell>
                    <TableCell>
                      <div className="font-medium">{d.name}</div>
                      {d.description && <div className="text-xs text-muted-foreground">{d.description}</div>}
                    </TableCell>
                    <TableCell>{d.manager_name || '-'}</TableCell>
                    <TableCell><Badge variant={d.is_active ? 'default' : 'secondary'}>{d.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(d); setForm({ name: d.name, code: d.code || '', manager_name: d.manager_name || '', description: d.description || '', is_active: d.is_active }); setDialogOpen(true); }}><Edit className="size-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={async () => { await api.deleteDepartment(d.id); loadData(); }}><Trash2 className="size-4 text-destructive" /></Button>
                      </div>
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
