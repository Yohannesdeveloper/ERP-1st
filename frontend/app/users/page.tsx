'use client';

import { useEffect, useState } from 'react';
import { api, User } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useFormDraft } from '@/lib/use-form-draft';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, ShieldCheck } from 'lucide-react';

interface Role {
  id: string;
  name: string;
  description?: string;
}

const ROLE_SUMMARY: Record<string, string> = {
  ADMIN: 'Controls everything',
  MANAGER: 'Manages business operations',
  CASHIER: 'Handles sales and payments',
  STOREKEEPER: 'Manages inventory',
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useI18n();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData, clearDraft] = useFormDraft('user-create', {
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role_id: '',
  });

  const loadData = async () => {
    try {
      const [usersRes, rolesRes] = await Promise.allSettled([api.getUsers(), api.getRoles()]);
      if (usersRes.status === 'fulfilled') {
        setUsers(Array.isArray(usersRes.value) ? usersRes.value : []);
      }
      if (rolesRes.status === 'fulfilled') {
        setRoles(Array.isArray(rolesRes.value) ? rolesRes.value : []);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.role_id) {
      setError('Please select a role.');
      return;
    }

    try {
      await api.createUser({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name || null,
        last_name: formData.last_name || null,
        role_id: formData.role_id,
      });
      setDialogOpen(false);
      clearDraft();
      loadData();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to create user');
    }
  };

  const handleRoleChange = async (userId: string, roleId: string) => {
    setError('');
    try {
      await api.updateUser(userId, { role_id: roleId });
      loadData();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to update role');
    }
  };

  const handleToggleActive = async (target: User) => {
    setError('');
    try {
      await api.updateUser(target.id, { is_active: !target.is_active });
      loadData();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to update status');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">Loading users...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('users.title')}</h1>
          <p className="text-muted-foreground">{t('users.subtitle')}</p>
        </div>

        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setError('');
          }}
        >
          <DialogTrigger render={<Button onClick={() => setDialogOpen(true)} />}>
            <Plus className="mr-2 h-4 w-4" />
            {t('users.add')}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('users.createTitle')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password * (min 6 chars)</Label>
                <Input
                  id="password"
                  type="password"
                  minLength={6}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role_id">Role *</Label>
                <select
                  id="role_id"
                  value={formData.role_id}
                  onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                  className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/45"
                >
                  <option value="">Select role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — {ROLE_SUMMARY[r.name] || r.description || ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create User</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {roles.map((role) => (
          <Card key={role.id}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-primary" />
                {role.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {(`role.${role.name}` as TranslationKey) ? t(`role.${role.name}` as TranslationKey) : ROLE_SUMMARY[role.name] || role.description}
            </CardContent>
          </Card>
        ))}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSelf = currentUser?.id === u.id;
                const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">
                      {fullName} {isSelf && <Badge variant="secondary" className="ml-2">You</Badge>}
                    </TableCell>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <select
                        disabled={isSelf}
                        value={u.role?.id || u.role_id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="neu-inset flex h-8 rounded-lg px-2.5 text-xs text-foreground outline-none disabled:opacity-60"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.is_active ? 'default' : 'destructive'}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {!isSelf && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(u)}
                        >
                          {u.is_active ? 'Disable' : 'Enable'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
