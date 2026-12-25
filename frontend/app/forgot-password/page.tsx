'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Layers, Loader2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(identifier);
      setMessage(res?.message || 'Reset request submitted to your workspace administrator.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit reset request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="neu-raised w-full max-w-md rounded-3xl p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="neu-accent flex size-10 items-center justify-center rounded-xl">
            <Layers className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-heading text-lg font-semibold text-foreground">Strata</p>
            <p className="text-xs text-muted-foreground">Account recovery</p>
          </div>
        </div>

        <h1 className="text-2xl font-semibold text-foreground">Reset password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your username or email. An administrator will receive a high-priority reset alert in Flags.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {message && (
            <Alert>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="identifier">Username or Email</Label>
            <Input
              id="identifier"
              placeholder="e.g. crm or user@company.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
            Request password reset
          </Button>
        </form>

        <Link href="/login" className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
