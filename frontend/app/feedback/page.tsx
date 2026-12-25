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

interface FeedbackRow {
  id: string;
  subject: string;
  message: string;
  category: string;
  submitted_name?: string | null;
  rating: number;
  status: string;
}

export default function FeedbackPage() {
  const [items, setItems] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ category: 'general', subject: '', message: '', rating: '5' });

  const loadData = async () => {
    try {
      setError('');
      setItems(await api.getFeedback<FeedbackRow>());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load feedback');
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
      await api.createFeedback({
        category: form.category,
        subject: form.subject,
        message: form.message,
        rating: parseInt(form.rating, 10) || 5,
      });
      setDialogOpen(false);
      setForm({ category: 'general', subject: '', message: '', rating: '5' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit feedback');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace Voice"
        title="Feedback"
        description="Collect internal team feedback, suggestions, and operational improvements."
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />Submit Feedback</Button>} />
            <DialogContent>
              <DialogHeader><DialogTitle>Submit feedback</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="fb_cat">Category</Label>
                    <select id="fb_cat" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="general">General</option>
                      <option value="operations">Operations</option>
                      <option value="hr">HR</option>
                      <option value="product">Product</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fb_rate">Rating (1-5)</Label>
                    <Input id="fb_rate" type="number" min={1} max={5} value={form.rating} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-1"><Label htmlFor="fb_sub">Subject</Label><Input id="fb_sub" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} required /></div>
                <div className="space-y-1"><Label htmlFor="fb_msg">Message</Label><Textarea id="fb_msg" rows={3} value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} required /></div>
                <div className="flex justify-end"><Button type="submit">Submit</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">TOTAL FEEDBACK</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{items.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">OPEN</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{items.filter((i) => i.status === 'open').length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">RESOLVED</CardTitle></CardHeader><CardContent><p className="num text-2xl font-semibold">{items.filter((i) => i.status === 'resolved').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No feedback submitted yet.</TableCell></TableRow>
              ) : (
                items.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell><div className="font-medium">{f.subject}</div><div className="text-xs text-muted-foreground">{f.message}</div></TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{f.category}</Badge></TableCell>
                    <TableCell className="text-xs">{f.submitted_name || '-'}</TableCell>
                    <TableCell className="num text-xs">{f.rating}/5</TableCell>
                    <TableCell>
                      <select
                        value={f.status}
                        onChange={async (e) => { await api.updateFeedbackStatus(f.id, e.target.value); loadData(); }}
                        className="h-7 rounded border border-input bg-background px-2 text-xs capitalize"
                      >
                        <option value="open">open</option>
                        <option value="reviewed">reviewed</option>
                        <option value="resolved">resolved</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={async () => { await api.deleteFeedback(f.id); loadData(); }}><Trash2 className="size-4 text-destructive" /></Button>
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
