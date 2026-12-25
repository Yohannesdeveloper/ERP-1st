'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { hasRole } from '@/lib/rbac';
import { useFormDraft } from '@/lib/use-form-draft';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CalendarCheck, CalendarOff, Check, Edit, Plus, Search, Trash2, Users, X } from 'lucide-react';

interface Employee {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  department: string | null;
  position: string | null;
  employment_type: string;
  hire_date: string;
  base_salary: string;
  status: string;
  notes: string | null;
}

interface AttendanceRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  attendance_date: string;
  status: string;
  notes: string | null;
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
}

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function HRPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const canDeleteEmployee = hasRole(user?.role?.name, ['ADMIN', 'HR_MANAGER']);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [empDialogOpen, setEmpDialogOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [attDialogOpen, setAttDialogOpen] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);

  const [empForm, setEmpForm, clearEmpDraft, restoreEmpDraft] = useFormDraft(
    'hr-employee',
    {
      employee_code: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      department: '',
      position: '',
      employment_type: 'full_time',
      hire_date: todayISO(),
      base_salary: '0',
      status: 'active',
      notes: '',
    },
    !editingEmp
  );

  const [attForm, setAttForm, clearAttDraft] = useFormDraft('hr-attendance', {
    employee_id: '',
    attendance_date: todayISO(),
    status: 'present',
    notes: '',
  });

  const [leaveForm, setLeaveForm, clearLeaveDraft] = useFormDraft('hr-leave', {
    employee_id: '',
    leave_type: 'annual',
    start_date: todayISO(),
    end_date: todayISO(),
    reason: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [empRes, attRes, leaveRes] = await Promise.allSettled([
        api.getEmployees<Employee>(search),
        api.getAttendance<AttendanceRecord>(),
        api.getLeaveRequests<LeaveRequest>(),
      ]);
      if (empRes.status === 'fulfilled') setEmployees(Array.isArray(empRes.value) ? empRes.value : []);
      if (attRes.status === 'fulfilled') setAttendance(Array.isArray(attRes.value) ? attRes.value : []);
      if (leaveRes.status === 'fulfilled') setLeaves(Array.isArray(leaveRes.value) ? leaveRes.value : []);
    } catch (err) {
      console.error('Failed to load HR data:', err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void Promise.resolve().then(() => loadAll());
  }, [loadAll]);

  const handleEmpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...empForm,
        email: empForm.email || null,
        phone: empForm.phone || null,
        department: empForm.department || null,
        position: empForm.position || null,
        notes: empForm.notes || null,
        base_salary: empForm.base_salary || '0',
      };
      if (editingEmp) {
        await api.updateEmployee(editingEmp.id, payload);
        restoreEmpDraft();
      } else {
        await api.createEmployee(payload);
        clearEmpDraft();
      }
      setEmpDialogOpen(false);
      setEditingEmp(null);
      loadAll();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to save employee');
    }
  };

  const handleEditEmp = (emp: Employee) => {
    setEditingEmp(emp);
    setEmpForm({
      employee_code: emp.employee_code,
      first_name: emp.first_name,
      last_name: emp.last_name,
      email: emp.email || '',
      phone: emp.phone || '',
      department: emp.department || '',
      position: emp.position || '',
      employment_type: emp.employment_type,
      hire_date: emp.hire_date || todayISO(),
      base_salary: emp.base_salary || '0',
      status: emp.status,
      notes: emp.notes || '',
    });
    setEmpDialogOpen(true);
  };

  const handleArchiveEmp = async (id: string) => {
    if (!confirm('Archive this employee?')) return;
    try {
      await api.archiveEmployee(id);
      loadAll();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to archive employee');
    }
  };

  const handleAttSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!attForm.employee_id) {
      setError('Please select an employee.');
      return;
    }
    try {
      await api.recordAttendance({
        ...attForm,
        notes: attForm.notes || null,
      });
      setAttDialogOpen(false);
      clearAttDraft();
      loadAll();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to record attendance');
    }
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!leaveForm.employee_id) {
      setError('Please select an employee.');
      return;
    }
    try {
      await api.createLeaveRequest({
        ...leaveForm,
        reason: leaveForm.reason || null,
      });
      setLeaveDialogOpen(false);
      clearLeaveDraft();
      loadAll();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to submit leave request');
    }
  };

  const handleLeaveDecision = async (id: string, status: 'approved' | 'rejected') => {
    setError('');
    try {
      await api.updateLeaveStatus(id, status);
      loadAll();
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to update leave status');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm font-medium text-muted-foreground">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="neu-emboss text-3xl font-semibold tracking-tight text-foreground">{t('hr.title')}</h1>
        <p className="text-muted-foreground">{t('hr.subtitle')}</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="employees" className="space-y-4">
        <TabsList>
          <TabsTrigger value="employees" className="gap-1.5">
            <Users className="h-4 w-4" />
            {t('hr.employees')}
          </TabsTrigger>
          <TabsTrigger value="attendance" className="gap-1.5">
            <CalendarCheck className="h-4 w-4" />
            {t('hr.attendance')}
          </TabsTrigger>
          <TabsTrigger value="leaves" className="gap-1.5">
            <CalendarOff className="h-4 w-4" />
            {t('hr.leaves')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
              <Input
                placeholder={t('common.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            <Dialog
              open={empDialogOpen}
              onOpenChange={(open) => {
                setEmpDialogOpen(open);
                if (!open) {
                  if (editingEmp) restoreEmpDraft();
                  setEditingEmp(null);
                  setError('');
                }
              }}
            >
              <DialogTrigger render={<Button onClick={() => setEmpDialogOpen(true)} />}>
                <Plus className="mr-2 h-4 w-4" />
                {t('hr.addEmployee')}
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{editingEmp ? t('hr.editEmployee') : t('hr.addEmployee')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleEmpSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emp_code">Employee Code *</Label>
                      <Input
                        id="emp_code"
                        required
                        placeholder="EMP-001"
                        value={empForm.employee_code}
                        onChange={(e) => setEmpForm({ ...empForm, employee_code: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_type">Employment Type</Label>
                      <select
                        id="emp_type"
                        value={empForm.employment_type}
                        onChange={(e) => setEmpForm({ ...empForm, employment_type: e.target.value })}
                        className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                      >
                        <option value="full_time">Full Time</option>
                        <option value="part_time">Part Time</option>
                        <option value="contract">Contract</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emp_fn">First Name *</Label>
                      <Input
                        id="emp_fn"
                        required
                        value={empForm.first_name}
                        onChange={(e) => setEmpForm({ ...empForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_ln">Last Name *</Label>
                      <Input
                        id="emp_ln"
                        required
                        value={empForm.last_name}
                        onChange={(e) => setEmpForm({ ...empForm, last_name: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emp_dept">Department</Label>
                      <Input
                        id="emp_dept"
                        value={empForm.department}
                        onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_pos">Position</Label>
                      <Input
                        id="emp_pos"
                        value={empForm.position}
                        onChange={(e) => setEmpForm({ ...empForm, position: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emp_phone">{t('common.phone')}</Label>
                      <Input
                        id="emp_phone"
                        value={empForm.phone}
                        onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_email">{t('common.email')}</Label>
                      <Input
                        id="emp_email"
                        type="email"
                        value={empForm.email}
                        onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emp_hire">Hire Date</Label>
                      <Input
                        id="emp_hire"
                        type="date"
                        value={empForm.hire_date}
                        onChange={(e) => setEmpForm({ ...empForm, hire_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_salary">Base Salary (ETB)</Label>
                      <Input
                        id="emp_salary"
                        type="number"
                        step="0.01"
                        value={empForm.base_salary}
                        onChange={(e) => setEmpForm({ ...empForm, base_salary: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emp_status">{t('common.status')}</Label>
                      <select
                        id="emp_status"
                        value={empForm.status}
                        onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                        className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                      >
                        <option value="active">Active</option>
                        <option value="on_leave">On Leave</option>
                        <option value="terminated">Terminated</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emp_notes">{t('common.notes')}</Label>
                    <Textarea
                      id="emp_notes"
                      rows={2}
                      value={empForm.notes}
                      onChange={(e) => setEmpForm({ ...empForm, notes: e.target.value })}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setEmpDialogOpen(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit">{t('common.save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>{t('common.name')}</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-right">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                        No employees found
                      </TableCell>
                    </TableRow>
                  ) : (
                    employees.map((emp) => (
                      <TableRow key={emp.id}>
                        <TableCell className="font-mono text-xs">{emp.employee_code}</TableCell>
                        <TableCell className="font-medium">
                          {emp.first_name} {emp.last_name}
                        </TableCell>
                        <TableCell>{emp.department || '-'}</TableCell>
                        <TableCell>{emp.position || '-'}</TableCell>
                        <TableCell>{parseFloat(emp.base_salary || '0').toFixed(2)} ETB</TableCell>
                        <TableCell>
                          <Badge variant={emp.status === 'active' ? 'default' : 'secondary'}>
                            {emp.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleEditEmp(emp)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            {canDeleteEmployee && (
                              <Button variant="ghost" size="icon" onClick={() => handleArchiveEmp(emp.id)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={attDialogOpen} onOpenChange={setAttDialogOpen}>
              <DialogTrigger render={<Button onClick={() => setAttDialogOpen(true)} />}>
                <Plus className="mr-2 h-4 w-4" />
                {t('hr.markAttendance')}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('hr.markAttendance')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAttSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="att_emp">Employee *</Label>
                    <select
                      id="att_emp"
                      value={attForm.employee_id}
                      onChange={(e) => setAttForm({ ...attForm, employee_id: e.target.value })}
                      className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                    >
                      <option value="">Select employee</option>
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.first_name} {e.last_name} ({e.employee_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="att_date">{t('common.date')} *</Label>
                      <Input
                        id="att_date"
                        type="date"
                        required
                        value={attForm.attendance_date}
                        onChange={(e) => setAttForm({ ...attForm, attendance_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="att_status">{t('common.status')} *</Label>
                      <select
                        id="att_status"
                        value={attForm.status}
                        onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                        className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                      >
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                        <option value="on_leave">On Leave</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="att_notes">{t('common.notes')}</Label>
                    <Textarea
                      id="att_notes"
                      rows={2}
                      value={attForm.notes}
                      onChange={(e) => setAttForm({ ...attForm, notes: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setAttDialogOpen(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit">{t('common.save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.date')}</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead>{t('common.notes')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                        No attendance records yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendance.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell>{rec.attendance_date}</TableCell>
                        <TableCell className="font-medium">
                          {rec.employee_name} ({rec.employee_code})
                        </TableCell>
                        <TableCell>
                          <Badge variant={rec.status === 'present' ? 'default' : 'secondary'}>
                            {rec.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{rec.notes || '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaves" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
              <DialogTrigger render={<Button onClick={() => setLeaveDialogOpen(true)} />}>
                <Plus className="mr-2 h-4 w-4" />
                {t('hr.requestLeave')}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('hr.requestLeave')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleLeaveSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="lv_emp">Employee *</Label>
                    <select
                      id="lv_emp"
                      value={leaveForm.employee_id}
                      onChange={(e) => setLeaveForm({ ...leaveForm, employee_id: e.target.value })}
                      className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                    >
                      <option value="">Select employee</option>
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.first_name} {e.last_name} ({e.employee_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lv_type">Leave Type *</Label>
                    <select
                      id="lv_type"
                      value={leaveForm.leave_type}
                      onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
                      className="neu-inset flex h-9 w-full rounded-lg px-3 py-1.5 text-sm text-foreground outline-none"
                    >
                      <option value="annual">Annual Leave</option>
                      <option value="sick">Sick Leave</option>
                      <option value="unpaid">Unpaid Leave</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lv_start">Start Date *</Label>
                      <Input
                        id="lv_start"
                        type="date"
                        required
                        value={leaveForm.start_date}
                        onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lv_end">End Date *</Label>
                      <Input
                        id="lv_end"
                        type="date"
                        required
                        value={leaveForm.end_date}
                        onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lv_reason">Reason</Label>
                    <Textarea
                      id="lv_reason"
                      rows={2}
                      value={leaveForm.reason}
                      onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setLeaveDialogOpen(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit">{t('common.save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader className="sr-only" />
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-right">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaves.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        No leave requests yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    leaves.map((lv) => (
                      <TableRow key={lv.id}>
                        <TableCell className="font-medium">
                          {lv.employee_name} ({lv.employee_code})
                        </TableCell>
                        <TableCell className="capitalize">{lv.leave_type}</TableCell>
                        <TableCell>
                          {lv.start_date} → {lv.end_date}
                        </TableCell>
                        <TableCell>{lv.reason || '-'}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              lv.status === 'approved'
                                ? 'default'
                                : lv.status === 'rejected'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                          >
                            {lv.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {lv.status === 'pending' && (
                            <div className="flex justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Approve"
                                onClick={() => handleLeaveDecision(lv.id, 'approved')}
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Reject"
                                onClick={() => handleLeaveDecision(lv.id, 'rejected')}
                              >
                                <X className="h-4 w-4 text-destructive" />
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
      </Tabs>
    </div>
  );
}
