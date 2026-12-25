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
import { Plus, Search, Trash2 } from 'lucide-react';

const STATUSES = ['todo', 'in_progress', 'review', 'done'] as const;
const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

interface TaskRow {
  id: string;
  title: string;
  description?: string | null;
  team_name?: string | null;
  assigned_name?: string | null;
  priority: string;
  status: string;
  due_date?: string | null;
}

interface TeamOption {
  id: string;
  name: string;
}

interface AssigneeOption {
  id: string;
  full_name: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [assignees, setAssignees] = useState<AssigneeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    due_date: '',
    team_id: '',
    assigned_to: '',
  });

  const loadData = async () => {
    try {
      setError('');
      const [tasksRes, teamsRes, usersRes] = await Promise.all([
        api.getTasks<TaskRow>(),
        api.getTeams<TeamOption>(),
        api.getCRMAssignees<AssigneeOption>().catch(() => []),
      ]);
      setTasks(tasksRes);
      setTeams(teamsRes);
      setAssignees(usersRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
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
      await api.createTask({
        title: form.title,
        description: form.description || null,
        priority: form.priority,
        status: form.status,
        due_date: form.due_date || null,
        team_id: form.team_id || null,
        assigned_to: form.assigned_to || null,
      });
      setDialogOpen(false);
      setForm({ title: '', description: '', priority: 'medium', status: 'todo', due_date: '', team_id: '', assigned_to: '' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    }
  };

  const filtered = tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (search && !String(t.title || '').toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="TaskHive"
        description="Assign operational tasks to teams and owners, track priorities, and monitor completion."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Add Task</Button>} />
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create task</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="t_title">Title</Label>
                  <Input id="t_title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="t_priority">Priority</Label>
                    <select id="t_priority" value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="t_due">Due date</Label>
                    <Input id="t_due" type="date" value={form.due_date} onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="t_team">Team</Label>
                    <select id="t_team" value={form.team_id} onChange={(e) => setForm((p) => ({ ...p, team_id: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">None</option>
                      {teams.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="t_owner">Assign to</Label>
                    <select id="t_owner" value={form.assigned_to} onChange={(e) => setForm((p) => ({ ...p, assigned_to: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Unassigned</option>
                      {assignees.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="t_desc">Description</Label>
                  <Textarea id="t_desc" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
                </div>
                <div className="flex justify-end">
                  <Button type="submit">Create task</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TOTAL TASKS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{tasks.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TO DO</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{tasks.filter((t) => t.status === 'todo').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">IN PROGRESS</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{tasks.filter((t) => t.status === 'in_progress').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">DONE</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{tasks.filter((t) => t.status === 'done').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(['all', ...STATUSES] as const).map((st) => (
              <Button key={st} size="sm" variant={statusFilter === st ? 'default' : 'outline'} onClick={() => setStatusFilter(st)} className="capitalize">
                {st.replace('_', ' ')}
              </Button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">Loading tasks...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No tasks yet.</TableCell></TableRow>
              ) : (
                filtered.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="font-medium">{t.title}</div>
                      {t.description && <div className="text-xs text-muted-foreground">{t.description}</div>}
                    </TableCell>
                    <TableCell className="text-xs">{t.team_name || '-'}</TableCell>
                    <TableCell className="text-xs">{t.assigned_name || 'Unassigned'}</TableCell>
                    <TableCell><Badge variant={t.priority === 'urgent' || t.priority === 'high' ? 'destructive' : 'secondary'} className="capitalize">{t.priority}</Badge></TableCell>
                    <TableCell>
                      <select
                        value={t.status}
                        onChange={async (e) => {
                          await api.updateTaskStatus(t.id, e.target.value);
                          loadData();
                        }}
                        className="h-7 rounded border border-input bg-background px-2 text-xs capitalize"
                      >
                        {STATUSES.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
                      </select>
                    </TableCell>
                    <TableCell className="text-xs">{t.due_date || '-'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={async () => { await api.deleteTask(t.id); loadData(); }}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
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
