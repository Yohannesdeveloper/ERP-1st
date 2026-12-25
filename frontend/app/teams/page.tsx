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
import { Edit, Plus, Search, Trash2, UsersRound } from 'lucide-react';

interface TeamRow {
  id: string;
  name: string;
  code?: string | null;
  department_id?: string | null;
  department_name?: string | null;
  lead_name?: string | null;
  description?: string | null;
  is_active: boolean;
}

interface DepartmentOption {
  id: string;
  name: string;
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TeamRow | null>(null);
  const [form, setForm] = useState({ name: '', code: '', department_id: '', lead_name: '', description: '', is_active: true });

  const loadData = async () => {
    try {
      setError('');
      const [teamsRes, deptRes] = await Promise.all([api.getTeams<TeamRow>(), api.getDepartments<DepartmentOption>()]);
      setTeams(teamsRes);
      setDepartments(deptRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teams');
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
        department_id: form.department_id || null,
        lead_name: form.lead_name || null,
        description: form.description || null,
        is_active: form.is_active,
      };
      if (editing) {
        await api.updateTeam(editing.id, payload);
      } else {
        await api.createTeam(payload);
      }
      setDialogOpen(false);
      setEditing(null);
      setForm({ name: '', code: '', department_id: '', lead_name: '', description: '', is_active: true });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save team');
    }
  };

  const filtered = teams.filter((t) =>
    [t.name, t.code, t.department_name, t.lead_name, t.description].some((v) => String(v || '').toLowerCase().includes(search.toLowerCase()))
  );

  const activeCount = teams.filter((t) => t.is_active).length;
  const inactiveCount = teams.filter((t) => !t.is_active).length;
  const deptsRepresented = new Set(teams.map((t) => t.department_id).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization Structure"
        title="Teams"
        description="Organize operational teams, department ownership and team leadership across your company workspace."
        actions={
          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setEditing(null); setForm({ name: '', code: '', department_id: '', lead_name: '', description: '', is_active: true }); } }}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Add Team</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>{editing ? 'Edit team' : 'Add team'}</DialogTitle></DialogHeader>
              <form onSubmit={handleSave} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label htmlFor="tm_name">Team name</Label><Input id="tm_name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></div>
                  <div className="space-y-1"><Label htmlFor="tm_code">Code</Label><Input id="tm_code" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. SALES-A" /></div>
                  <div className="space-y-1">
                    <Label htmlFor="tm_dept">Department</Label>
                    <select id="tm_dept" value={form.department_id} onChange={(e) => setForm((p) => ({ ...p, department_id: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">None</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1"><Label htmlFor="tm_lead">Team lead</Label><Input id="tm_lead" value={form.lead_name} onChange={(e) => setForm((p) => ({ ...p, lead_name: e.target.value }))} /></div>
                </div>
                <div className="space-y-1"><Label htmlFor="tm_desc">Description</Label><Textarea id="tm_desc" rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} /></div>
                {editing && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
                    Active team
                  </label>
                )}
                <div className="flex justify-end"><Button type="submit">{editing ? 'Update' : 'Create'}</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TOTAL TEAMS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{teams.length}</p><p className="text-xs text-muted-foreground">Current company scope</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">ACTIVE</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{activeCount}</p><p className="text-xs text-muted-foreground">Operational teams</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">INACTIVE</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{inactiveCount}</p><p className="text-xs text-muted-foreground">Inactive team records</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">DEPARTMENTS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{deptsRepresented}</p><p className="text-xs text-muted-foreground">Departments represented</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input placeholder="Search teams by name, code, department or description..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <span className="num text-xs text-muted-foreground">{filtered.length} teams</span>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading teams...</p>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <UsersRound className="mb-3 size-10 text-muted-foreground/70" />
              <p className="font-medium">No teams yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Create your first team to begin organizing work groups.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Lead</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="num text-xs">{t.code || '-'}</TableCell>
                    <TableCell><div className="font-medium">{t.name}</div>{t.description && <div className="text-xs text-muted-foreground">{t.description}</div>}</TableCell>
                    <TableCell>{t.department_name || '-'}</TableCell>
                    <TableCell>{t.lead_name || '-'}</TableCell>
                    <TableCell><Badge variant={t.is_active ? 'default' : 'secondary'}>{t.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(t); setForm({ name: t.name, code: t.code || '', department_id: t.department_id || '', lead_name: t.lead_name || '', description: t.description || '', is_active: t.is_active }); setDialogOpen(true); }}><Edit className="size-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={async () => { await api.deleteTeam(t.id); loadData(); }}><Trash2 className="size-4 text-destructive" /></Button>
                      </div>
                    </TableCell>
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
