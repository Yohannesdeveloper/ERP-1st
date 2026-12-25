'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { canAccessRoute } from '@/lib/rbac';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  if (!user) return null;

  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your signed-in identity, assigned role, and workspace access."
        actions={
          canAccessRoute(user.role?.name, '/settings') ? (
            <Link href="/settings">
              <Button variant="outline">Company settings</Button>
            </Link>
          ) : null
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <UserIcon className="size-4" aria-hidden="true" />
                  Full name
                </dt>
                <dd className="font-medium text-foreground">{fullName}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <dt className="text-muted-foreground">Username</dt>
                <dd className="num font-medium text-foreground">{user.username}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="size-4" aria-hidden="true" />
                  Email
                </dt>
                <dd className="font-medium text-foreground">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Role
                </dt>
                <dd>
                  <Badge variant="default">{user.role?.name || 'USER'}</Badge>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session & status</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <dt className="text-muted-foreground">Account status</dt>
                <dd>
                  <Badge variant={user.is_active ? 'default' : 'secondary'}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <dt className="text-muted-foreground">User ID</dt>
                <dd className="num text-xs text-muted-foreground">{user.id}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Company ID</dt>
                <dd className="num text-xs text-muted-foreground">{user.company_id}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwError('');
              setPwSuccess('');
              if (newPassword !== confirmPassword) {
                setPwError('New passwords do not match.');
                return;
              }
              setSaving(true);
              try {
                await api.changePassword({ current_password: currentPassword, new_password: newPassword });
                setPwSuccess('Password updated successfully.');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
              } catch (err) {
                setPwError(err instanceof Error ? err.message : 'Failed to update password');
              } finally {
                setSaving(false);
              }
            }}
            className="grid gap-4 sm:grid-cols-3"
          >
            {pwError && (
              <Alert variant="destructive" className="sm:col-span-3">
                <AlertDescription>{pwError}</AlertDescription>
              </Alert>
            )}
            {pwSuccess && (
              <Alert className="sm:col-span-3">
                <AlertDescription>{pwSuccess}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="cur_pw">Current password</Label>
              <Input id="cur_pw" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new_pw">New password</Label>
              <Input id="new_pw" type="password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="conf_pw">Confirm new password</Label>
              <Input id="conf_pw" type="password" minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>
            <div className="flex justify-end sm:col-span-3">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
