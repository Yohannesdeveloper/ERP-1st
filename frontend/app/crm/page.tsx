'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { hasRole } from '@/lib/rbac';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Check,
  CheckCircle2,
  Circle,
  Columns3,
  Edit,
  LayoutList,
  MessageSquarePlus,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

interface CRMLead {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  company_name?: string | null;
  source: string;
  stage: string;
  priority: string;
  score: number;
  estimated_value: string | number;
  notes?: string | null;
  assigned_to?: string | null;
  assigned_name?: string | null;
  converted_customer_id?: string | null;
  created_at: string;
}

interface CRMActivity {
  id: string;
  lead_id: string;
  activity_type: string;
  subject: string;
  notes?: string | null;
  due_date?: string | null;
  completed: boolean;
  created_at: string;
}

interface CRMQuote {
  id: string;
  lead_id: string;
  lead_name: string;
  quote_number: string;
  title: string;
  amount: string | number;
  valid_until?: string | null;
  status: string;
  notes?: string | null;
  created_at: string;
}

interface CRMApproval {
  id: string;
  lead_id?: string | null;
  lead_name?: string | null;
  quote_id?: string | null;
  request_type: string;
  title: string;
  amount: string | number;
  reason?: string | null;
  status: string;
  created_at: string;
}

interface CRMAssignee {
  id: string;
  username: string;
  full_name: string;
  role_name: string;
}

interface CRMSummary {
  total_leads: number;
  open_leads: number;
  won_leads: number;
  lost_leads: number;
  conversion_rate: number;
  pipeline_value: string | number;
  won_value: string | number;
  pending_follow_ups: number;
  overdue_follow_ups: number;
  total_quotes: number;
  accepted_quotes_value: string | number;
  pending_approvals: number;
}

const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] as const;
const SOURCES = ['direct', 'website', 'referral', 'social', 'cold_call', 'event'] as const;
const PRIORITIES = ['hot', 'warm', 'cold'] as const;

const STAGE_BADGE: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  new: 'secondary',
  contacted: 'outline',
  qualified: 'default',
  proposal: 'default',
  won: 'default',
  lost: 'destructive',
};

const PRIORITY_BADGE: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  hot: 'destructive',
  warm: 'default',
  cold: 'secondary',
};

const emptyLeadForm = {
  name: '',
  company_name: '',
  email: '',
  phone: '',
  source: 'direct',
  stage: 'new',
  priority: 'warm',
  score: '60',
  estimated_value: '0',
  assigned_to: '',
  notes: '',
};

const emptyActivityForm = {
  activity_type: 'call',
  subject: '',
  due_date: '',
  notes: '',
};

const emptyQuoteForm = {
  lead_id: '',
  title: '',
  amount: '0',
  valid_until: '',
  notes: '',
};

const emptyApprovalForm = {
  lead_id: '',
  request_type: 'quote',
  title: '',
  amount: '0',
  reason: '',
};

export default function CRMPage() {
  const { user } = useAuth();
  const canDeleteLead = hasRole(user?.role?.name, ['ADMIN', 'CRM_MANAGER']);

  const [tab, setTab] = useState('leads');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [quotes, setQuotes] = useState<CRMQuote[]>([]);
  const [approvals, setApprovals] = useState<CRMApproval[]>([]);
  const [assignees, setAssignees] = useState<CRMAssignee[]>([]);
  const [summary, setSummary] = useState<CRMSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [leadDialogOpen, setLeadDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CRMLead | null>(null);
  const [leadForm, setLeadForm] = useState(emptyLeadForm);

  const [activityLead, setActivityLead] = useState<CRMLead | null>(null);
  const [activities, setActivities] = useState<CRMActivity[]>([]);
  const [activityForm, setActivityForm] = useState(emptyActivityForm);

  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState(emptyQuoteForm);

  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [approvalForm, setApprovalForm] = useState(emptyApprovalForm);

  const loadData = useCallback(async () => {
    try {
      setError('');
      const [leadsRes, summaryRes, quotesRes, approvalsRes, assigneesRes] = await Promise.all([
        api.getCRMLeads<CRMLead>({ stage: stageFilter, assigned_to: assigneeFilter, search }),
        api.getCRMSummary<CRMSummary>(),
        api.getCRMQuotes<CRMQuote>(),
        api.getCRMApprovals<CRMApproval>(),
        api.getCRMAssignees<CRMAssignee>(),
      ]);
      setLeads(Array.isArray(leadsRes) ? leadsRes : []);
      setSummary(summaryRes ?? null);
      setQuotes(Array.isArray(quotesRes) ? quotesRes : []);
      setApprovals(Array.isArray(approvalsRes) ? approvalsRes : []);
      setAssignees(Array.isArray(assigneesRes) ? assigneesRes : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CRM data');
    } finally {
      setLoading(false);
    }
  }, [stageFilter, assigneeFilter, search]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: leadForm.name,
        company_name: leadForm.company_name || null,
        email: leadForm.email || null,
        phone: leadForm.phone || null,
        source: leadForm.source,
        stage: leadForm.stage,
        priority: leadForm.priority,
        score: parseInt(leadForm.score || '50', 10) || 50,
        estimated_value: parseFloat(leadForm.estimated_value || '0') || 0,
        assigned_to: leadForm.assigned_to || null,
        notes: leadForm.notes || null,
      };
      if (editingLead) {
        await api.updateCRMLead(editingLead.id, payload);
      } else {
        await api.createCRMLead(payload);
      }
      setLeadDialogOpen(false);
      setEditingLead(null);
      setLeadForm(emptyLeadForm);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save lead');
    }
  };

  const handleEditLead = (lead: CRMLead) => {
    setEditingLead(lead);
    setLeadForm({
      name: lead.name,
      company_name: lead.company_name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      source: lead.source || 'direct',
      stage: lead.stage || 'new',
      priority: lead.priority || 'warm',
      score: String(lead.score ?? 50),
      estimated_value: String(lead.estimated_value ?? '0'),
      assigned_to: lead.assigned_to || '',
      notes: lead.notes || '',
    });
    setLeadDialogOpen(true);
  };

  const handleStageChange = async (leadId: string, stage: string) => {
    try {
      await api.updateCRMLead(leadId, { stage });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update stage');
    }
  };

  const handleConvertLead = async (lead: CRMLead) => {
    if (!confirm(`Convert "${lead.name}" into an ERP customer?`)) return;
    try {
      await api.convertCRMLead(lead.id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert lead');
    }
  };

  const handleArchiveLead = async (id: string) => {
    if (!confirm('Archive this lead?')) return;
    try {
      await api.archiveCRMLead(id);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive lead');
    }
  };

  const openActivities = async (lead: CRMLead) => {
    setActivityLead(lead);
    setActivityForm(emptyActivityForm);
    try {
      const list = await api.getCRMActivities<CRMActivity>(lead.id);
      setActivities(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activities');
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityLead) return;
    try {
      await api.createCRMActivity({
        lead_id: activityLead.id,
        activity_type: activityForm.activity_type,
        subject: activityForm.subject,
        due_date: activityForm.due_date || null,
        notes: activityForm.notes || null,
      });
      setActivityForm(emptyActivityForm);
      const list = await api.getCRMActivities<CRMActivity>(activityLead.id);
      setActivities(list);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add activity');
    }
  };

  const handleToggleActivity = async (id: string) => {
    if (!activityLead) return;
    try {
      await api.toggleCRMActivity(id);
      const list = await api.getCRMActivities<CRMActivity>(activityLead.id);
      setActivities(list);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update activity');
    }
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createCRMQuote({
        lead_id: quoteForm.lead_id,
        title: quoteForm.title,
        amount: parseFloat(quoteForm.amount || '0') || 0,
        valid_until: quoteForm.valid_until || null,
        notes: quoteForm.notes || null,
      });
      setQuoteDialogOpen(false);
      setQuoteForm(emptyQuoteForm);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create quote');
    }
  };

  const handleQuoteStatus = async (id: string, status: string) => {
    try {
      await api.updateCRMQuoteStatus(id, status);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update quote');
    }
  };

  const handleCreateApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createCRMApproval({
        lead_id: approvalForm.lead_id || null,
        request_type: approvalForm.request_type,
        title: approvalForm.title,
        amount: parseFloat(approvalForm.amount || '0') || 0,
        reason: approvalForm.reason || null,
      });
      setApprovalDialogOpen(false);
      setApprovalForm(emptyApprovalForm);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit approval');
    }
  };

  const handleApprovalStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.updateCRMApprovalStatus(id, status);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update approval');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Growth Intelligence"
        title="CRM Workspace"
        description="Manage leads, deals, quotes, activities, approvals, and sales performance."
        actions={
          <Dialog
            open={leadDialogOpen}
            onOpenChange={(open) => {
              setLeadDialogOpen(open);
              if (!open) {
                setEditingLead(null);
                setLeadForm(emptyLeadForm);
              }
            }}
          >
            <DialogTrigger render={<Button className="gap-2"><Plus className="size-4" />New lead</Button>} />
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingLead ? 'Edit lead' : 'Add new lead'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSaveLead} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_name">Contact name</Label>
                    <Input id="lead_name" value={leadForm.name} onChange={(e) => setLeadForm((p) => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_company">Company</Label>
                    <Input id="lead_company" value={leadForm.company_name} onChange={(e) => setLeadForm((p) => ({ ...p, company_name: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_email">Email</Label>
                    <Input id="lead_email" type="email" value={leadForm.email} onChange={(e) => setLeadForm((p) => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_phone">Phone</Label>
                    <Input id="lead_phone" value={leadForm.phone} onChange={(e) => setLeadForm((p) => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_source">Source</Label>
                    <select
                      id="lead_source"
                      value={leadForm.source}
                      onChange={(e) => setLeadForm((p) => ({ ...p, source: e.target.value }))}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {SOURCES.map((src) => (
                        <option key={src} value={src}>{src.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_stage">Stage</Label>
                    <select
                      id="lead_stage"
                      value={leadForm.stage}
                      onChange={(e) => setLeadForm((p) => ({ ...p, stage: e.target.value }))}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_priority">Priority</Label>
                    <select
                      id="lead_priority"
                      value={leadForm.priority}
                      onChange={(e) => setLeadForm((p) => ({ ...p, priority: e.target.value }))}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {PRIORITIES.map((pr) => (
                        <option key={pr} value={pr}>{pr}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_score">Lead score (0-100)</Label>
                    <Input
                      id="lead_score"
                      type="number"
                      min={0}
                      max={100}
                      value={leadForm.score}
                      onChange={(e) => setLeadForm((p) => ({ ...p, score: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_value">Estimated value (ETB)</Label>
                    <Input
                      id="lead_value"
                      type="number"
                      step="0.01"
                      value={leadForm.estimated_value}
                      onChange={(e) => setLeadForm((p) => ({ ...p, estimated_value: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lead_assignee">Assigned to</Label>
                    <select
                      id="lead_assignee"
                      value={leadForm.assigned_to}
                      onChange={(e) => setLeadForm((p) => ({ ...p, assigned_to: e.target.value }))}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Auto (Me)</option>
                      {assignees.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.full_name} ({a.role_name})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lead_notes">Notes</Label>
                  <Textarea id="lead_notes" rows={3} value={leadForm.notes} onChange={(e) => setLeadForm((p) => ({ ...p, notes: e.target.value }))} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="submit">{editingLead ? 'Update lead' : 'Create lead'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Open pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="num text-2xl font-semibold">{Number(summary?.pipeline_value ?? 0).toLocaleString()} ETB</p>
            <p className="text-xs text-muted-foreground">{summary?.open_leads ?? 0} active deals</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Won &amp; conversion</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="num text-2xl font-semibold">{Number(summary?.won_value ?? 0).toLocaleString()} ETB</p>
            <p className="text-xs text-muted-foreground">
              {summary?.won_leads ?? 0} won · {Number(summary?.conversion_rate ?? 0).toFixed(1)}% rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Follow-ups</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="num text-2xl font-semibold">{summary?.pending_follow_ups ?? 0}</p>
            <p className="text-xs text-muted-foreground">{summary?.overdue_follow_ups ?? 0} overdue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Quotes &amp; approvals</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="num text-2xl font-semibold">{summary?.total_quotes ?? 0} quotes</p>
            <p className="text-xs text-muted-foreground">{summary?.pending_approvals ?? 0} pending approvals</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="leads">Leads &amp; Deals ({leads.length})</TabsTrigger>
          <TabsTrigger value="quotes">Quotes ({quotes.length})</TabsTrigger>
          <TabsTrigger value="approvals">Approvals ({approvals.length})</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        {/* LEADS & DEALS */}
        <TabsContent value="leads" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', ...STAGES] as const).map((st) => (
                  <Button
                    key={st}
                    type="button"
                    size="sm"
                    variant={stageFilter === st ? 'default' : 'outline'}
                    onClick={() => setStageFilter(st)}
                    className="capitalize"
                  >
                    {st}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by assignee"
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="all">All owners</option>
                  {assignees.map((a) => (
                    <option key={a.id} value={a.id}>{a.full_name}</option>
                  ))}
                </select>
                <div className="relative w-52">
                  <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search leads..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex rounded-md border border-input p-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === 'table' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('table')}
                    aria-label="Table view"
                  >
                    <LayoutList className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('kanban')}
                    aria-label="Kanban board view"
                  >
                    <Columns3 className="size-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {viewMode === 'table' ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lead</TableHead>
                      <TableHead>Priority &amp; Score</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead className="text-right">Value (ETB)</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Loading leads...</TableCell></TableRow>
                    ) : leads.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No leads found.</TableCell></TableRow>
                    ) : (
                      leads.map((lead) => (
                        <TableRow key={lead.id}>
                          <TableCell>
                            <div className="font-medium">{lead.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {lead.company_name || lead.email || lead.phone || '-'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant={PRIORITY_BADGE[lead.priority] || 'secondary'} className="capitalize">
                                {lead.priority}
                              </Badge>
                              <span className="num text-xs text-muted-foreground">{lead.score}/100</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{lead.assigned_name || 'Unassigned'}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant={STAGE_BADGE[lead.stage] || 'secondary'} className="capitalize">{lead.stage}</Badge>
                              <select
                                aria-label={`Change stage for ${lead.name}`}
                                value={lead.stage}
                                onChange={(e) => handleStageChange(lead.id, e.target.value)}
                                className="h-7 rounded border border-input bg-background px-1.5 text-xs capitalize"
                              >
                                {STAGES.map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </div>
                          </TableCell>
                          <TableCell className="num text-right font-medium">
                            {Number(lead.estimated_value || 0).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" title="Activities" onClick={() => openActivities(lead)}>
                                <MessageSquarePlus className="size-4" />
                              </Button>
                              {!lead.converted_customer_id && (
                                <Button variant="ghost" size="icon" title="Convert to customer" onClick={() => handleConvertLead(lead)}>
                                  <UserPlus className="size-4 text-primary" />
                                </Button>
                              )}
                              <Button variant="ghost" size="icon" title="Edit" onClick={() => handleEditLead(lead)}>
                                <Edit className="size-4" />
                              </Button>
                              {canDeleteLead && (
                                <Button variant="ghost" size="icon" title="Archive" onClick={() => handleArchiveLead(lead.id)}>
                                  <Trash2 className="size-4 text-destructive" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              ) : (
                <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
                  {STAGES.map((stage) => {
                    const colLeads = leads.filter((l) => l.stage === stage);
                    const colValue = colLeads.reduce((sum, l) => sum + Number(l.estimated_value || 0), 0);
                    return (
                      <div key={stage} className="rounded-xl border border-border/70 bg-muted/40 p-2.5">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wide">{stage}</span>
                          <Badge variant="outline" className="num text-[10px]">{colLeads.length}</Badge>
                        </div>
                        <p className="num mb-2 text-[11px] text-muted-foreground">{colValue.toLocaleString()} ETB</p>
                        <div className="space-y-2">
                          {colLeads.map((lead) => (
                            <div key={lead.id} className="rounded-lg border border-border bg-card p-2.5 text-xs shadow-xs">
                              <div className="flex items-start justify-between gap-1">
                                <span className="font-semibold">{lead.name}</span>
                                <Badge variant={PRIORITY_BADGE[lead.priority] || 'secondary'} className="text-[10px] capitalize">
                                  {lead.priority}
                                </Badge>
                              </div>
                              {lead.company_name && <p className="text-[11px] text-muted-foreground">{lead.company_name}</p>}
                              <p className="num mt-1.5 font-medium">{Number(lead.estimated_value || 0).toLocaleString()} ETB</p>
                              <div className="mt-2 flex items-center justify-between gap-1">
                                <select
                                  aria-label={`Move ${lead.name} stage`}
                                  value={lead.stage}
                                  onChange={(e) => handleStageChange(lead.id, e.target.value)}
                                  className="h-6 rounded border border-input bg-background px-1 text-[11px] capitalize"
                                >
                                  {STAGES.map((st) => (
                                    <option key={st} value={st}>{st}</option>
                                  ))}
                                </select>
                                <Button variant="ghost" size="icon" className="size-6" onClick={() => openActivities(lead)}>
                                  <MessageSquarePlus className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* QUOTES */}
        <TabsContent value="quotes">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sales Quotes</CardTitle>
              <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
                <DialogTrigger render={<Button size="sm" className="gap-1.5"><Plus className="size-4" />New quote</Button>} />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create quote</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateQuote} className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="q_lead">Lead</Label>
                      <select
                        id="q_lead"
                        value={quoteForm.lead_id}
                        onChange={(e) => setQuoteForm((p) => ({ ...p, lead_id: e.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        required
                      >
                        <option value="">Select lead</option>
                        {leads.map((l) => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="q_title">Quote title</Label>
                      <Input id="q_title" value={quoteForm.title} onChange={(e) => setQuoteForm((p) => ({ ...p, title: e.target.value }))} required />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="q_amount">Amount (ETB)</Label>
                        <Input id="q_amount" type="number" step="0.01" value={quoteForm.amount} onChange={(e) => setQuoteForm((p) => ({ ...p, amount: e.target.value }))} required />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="q_valid">Valid until</Label>
                        <Input id="q_valid" type="date" value={quoteForm.valid_until} onChange={(e) => setQuoteForm((p) => ({ ...p, valid_until: e.target.value }))} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="q_notes">Notes</Label>
                      <Textarea id="q_notes" rows={2} value={quoteForm.notes} onChange={(e) => setQuoteForm((p) => ({ ...p, notes: e.target.value }))} />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit">Create quote</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quote #</TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Valid until</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount (ETB)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotes.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No quotes created yet.</TableCell></TableRow>
                  ) : (
                    quotes.map((q) => (
                      <TableRow key={q.id}>
                        <TableCell className="num font-medium">{q.quote_number}</TableCell>
                        <TableCell>{q.lead_name}</TableCell>
                        <TableCell>{q.title}</TableCell>
                        <TableCell>{q.valid_until || '-'}</TableCell>
                        <TableCell>
                          <select
                            aria-label={`Status for ${q.quote_number}`}
                            value={q.status}
                            onChange={(e) => handleQuoteStatus(q.id, e.target.value)}
                            className="h-7 rounded border border-input bg-background px-2 text-xs capitalize"
                          >
                            <option value="draft">draft</option>
                            <option value="sent">sent</option>
                            <option value="accepted">accepted</option>
                            <option value="rejected">rejected</option>
                          </select>
                        </TableCell>
                        <TableCell className="num text-right font-medium">{Number(q.amount || 0).toLocaleString()}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* APPROVALS */}
        <TabsContent value="approvals">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Deal &amp; Quote Approvals</CardTitle>
              <Dialog open={approvalDialogOpen} onOpenChange={setApprovalDialogOpen}>
                <DialogTrigger render={<Button size="sm" className="gap-1.5"><Plus className="size-4" />Request approval</Button>} />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>New approval request</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateApproval} className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="ap_type">Request type</Label>
                        <select
                          id="ap_type"
                          value={approvalForm.request_type}
                          onChange={(e) => setApprovalForm((p) => ({ ...p, request_type: e.target.value }))}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          <option value="quote">Quote approval</option>
                          <option value="discount">Discount exception</option>
                          <option value="deal_close">Deal close</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="ap_lead">Lead (optional)</Label>
                        <select
                          id="ap_lead"
                          value={approvalForm.lead_id}
                          onChange={(e) => setApprovalForm((p) => ({ ...p, lead_id: e.target.value }))}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          <option value="">None</option>
                          {leads.map((l) => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="ap_title">Title</Label>
                      <Input id="ap_title" value={approvalForm.title} onChange={(e) => setApprovalForm((p) => ({ ...p, title: e.target.value }))} required />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="ap_amount">Amount (ETB)</Label>
                      <Input id="ap_amount" type="number" step="0.01" value={approvalForm.amount} onChange={(e) => setApprovalForm((p) => ({ ...p, amount: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="ap_reason">Reason</Label>
                      <Textarea id="ap_reason" rows={2} value={approvalForm.reason} onChange={(e) => setApprovalForm((p) => ({ ...p, reason: e.target.value }))} />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit">Submit request</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead className="text-right">Amount (ETB)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvals.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No approval requests yet.</TableCell></TableRow>
                  ) : (
                    approvals.map((ap) => (
                      <TableRow key={ap.id}>
                        <TableCell>
                          <div className="font-medium">{ap.title}</div>
                          {ap.reason && <div className="text-xs text-muted-foreground">{ap.reason}</div>}
                        </TableCell>
                        <TableCell className="capitalize text-xs">{ap.request_type.replace('_', ' ')}</TableCell>
                        <TableCell className="text-xs">{ap.lead_name || '-'}</TableCell>
                        <TableCell className="num text-right">{Number(ap.amount || 0).toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant={ap.status === 'approved' ? 'default' : ap.status === 'rejected' ? 'destructive' : 'secondary'} className="capitalize">
                            {ap.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {ap.status === 'pending' && (
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" title="Approve" onClick={() => handleApprovalStatus(ap.id, 'approved')}>
                                <Check className="size-4 text-primary" />
                              </Button>
                              <Button variant="ghost" size="icon" title="Reject" onClick={() => handleApprovalStatus(ap.id, 'rejected')}>
                                <X className="size-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PERFORMANCE */}
        <TabsContent value="performance">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Pipeline &amp; Conversion Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">Total leads</span>
                  <span className="num font-medium">{summary?.total_leads ?? 0}</span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">Won / Lost deals</span>
                  <span className="num font-medium">{summary?.won_leads ?? 0} / {summary?.lost_leads ?? 0}</span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">Conversion rate</span>
                  <span className="num font-medium">{Number(summary?.conversion_rate ?? 0).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between border-b border-border/60 pb-2">
                  <span className="text-muted-foreground">Accepted quotes value</span>
                  <span className="num font-medium">{Number(summary?.accepted_quotes_value ?? 0).toLocaleString()} ETB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Overdue follow-ups</span>
                  <span className="num font-medium text-destructive">{summary?.overdue_follow_ups ?? 0}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Stage Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {STAGES.map((st) => {
                  const stageLeads = leads.filter((l) => l.stage === st);
                  const val = stageLeads.reduce((acc, l) => acc + Number(l.estimated_value || 0), 0);
                  return (
                    <div key={st} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
                      <span className="capitalize">{st} ({stageLeads.length})</span>
                      <span className="num font-medium">{val.toLocaleString()} ETB</span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Follow-ups / Activities Dialog */}
      <Dialog open={!!activityLead} onOpenChange={(open) => !open && setActivityLead(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Follow-ups — {activityLead?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddActivity} className="space-y-3 border-b border-border pb-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="act_type">Type</Label>
                <select
                  id="act_type"
                  value={activityForm.activity_type}
                  onChange={(e) => setActivityForm((p) => ({ ...p, activity_type: e.target.value }))}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="call">Call</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="note">Note</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="act_due">Due date</Label>
                <Input id="act_due" type="date" value={activityForm.due_date} onChange={(e) => setActivityForm((p) => ({ ...p, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="act_subject">Subject</Label>
              <Input
                id="act_subject"
                placeholder="e.g. Send pricing proposal"
                value={activityForm.subject}
                onChange={(e) => setActivityForm((p) => ({ ...p, subject: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="act_notes">Notes</Label>
              <Input id="act_notes" placeholder="Optional details..." value={activityForm.notes} onChange={(e) => setActivityForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm">Log activity</Button>
            </div>
          </form>

          <div className="max-h-64 space-y-2 overflow-y-auto pt-1">
            {activities.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No activities logged yet.</p>
            ) : (
              activities.map((act) => (
                <div key={act.id} className="flex items-start gap-2.5 rounded-lg border border-border/60 p-2.5 text-sm">
                  <button
                    type="button"
                    onClick={() => handleToggleActivity(act.id)}
                    className="mt-0.5 text-muted-foreground hover:text-primary"
                    aria-label="Toggle completed"
                  >
                    {act.completed ? <CheckCircle2 className="size-4 text-primary" /> : <Circle className="size-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] capitalize">{act.activity_type}</Badge>
                      <span className={act.completed ? 'line-through text-muted-foreground' : 'font-medium'}>{act.subject}</span>
                    </div>
                    {act.notes && <p className="mt-0.5 text-xs text-muted-foreground">{act.notes}</p>}
                    {act.due_date && <p className="mt-0.5 text-[11px] text-muted-foreground">Due: {act.due_date}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
