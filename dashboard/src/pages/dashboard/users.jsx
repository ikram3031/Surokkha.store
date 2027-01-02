import { useAuth } from '@/lib/auth-context';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SystemUsersTable } from '@/components/dashboard/system-users-table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Search, UserPlus, Trash2, X, Mail, Pencil, KeyRound, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useSystemUsers } from '@/hooks/use-users';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';
import { ResetPasswordDialog } from '@/components/dashboard/reset-password-dialog';
import { EditUserDialog } from '@/components/dashboard/edit-user-dialog';
import { UserAccessDialog } from '@/components/dashboard/user-access-dialog';
import { formatDateTime } from '@/utils/dateHelper';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { apiClient } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/error-handler';
import styles from '@/styles/styles.json';
import { PageHeader } from '@/components/ui/page-header';

// Renders the system users and staff management dashboard with invite modal and role controls
const UsersPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const roleFilter = searchParams.get('role') || 'All';
  const urlSearch = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const { user: currentUser } = useAuth();
  const isOwner = currentUser?.role === 'Owner';
  const [newUserRole, setNewUserRole] = useState(isOwner ? 'Admin' : 'Manager');
  const [newUserGetMail, setNewUserGetMail] = useState(false);

  const [toggling, setToggling] = useState(null);
  const [togglingMail, setTogglingMail] = useState(null);
  const [resendingInvite, setResendingInvite] = useState(null);
  const [resetPasswordTarget, setResetPasswordTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [accessTarget, setAccessTarget] = useState(null);
  const [singleRevokeTarget, setSingleRevokeTarget] = useState(null);
  const [isRevokingSingle, setIsRevokingSingle] = useState(false);

  const queryClient = useQueryClient();

  const { data: usersData, isLoading: isUsersLoading, isError: isUsersError, refetch: refetchUsers } = useSystemUsers({
    search: debouncedSearch,
    role: roleFilter !== 'All' ? roleFilter : undefined,
    page: currentPage,
    limit: 15,
  });

  const usersList = usersData?.data ?? [];

  // Mirrors backend permission hierarchy for staff actions
  const canManageStaff = (target) =>
    currentUser?.role === 'Owner' || (currentUser?.role === 'Admin' && !['Owner', 'Admin'].includes(target.role));

  // Toggles a staff user's active status
  const handleToggleStaffStatus = async (id, currentStatus) => {
    setToggling(id);
    const newActive = currentStatus !== 'Active';
    try {
      await apiClient.put(`/api/v1/users/${id}`, { isActive: newActive });
      toast.success(`User status updated to ${newActive ? 'Active' : 'Inactive'}.`);
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update user status.'));
    } finally {
      setToggling(null);
    }
  };

  // Toggles email notification flag for a staff user
  const handleToggleStaffMail = async (id, currentVal) => {
    setTogglingMail(id);
    const newVal = !currentVal;
    try {
      await apiClient.put(`/api/v1/users/${id}`, { receiveEmailNotifications: newVal });
      toast.success(`Email notification ${newVal ? 'activated' : 'deactivated'}.`);
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update email notification settings.'));
    } finally {
      setTogglingMail(null);
    }
  };

  // Resends account invitation email to a pending staff user
  const handleResendStaffInvite = async (id, name) => {
    setResendingInvite(id);
    try {
      const res = await apiClient.post(`/api/v1/users/${id}/resend-invite`, {
        domain: window.location.origin,
      });
      toast.success(res.data?.message || `Invitation email resent to ${name}.`);
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to resend invitation to ${name}.`);
    } finally {
      setResendingInvite(null);
    }
  };

  // Revokes access for a single staff user from mobile cards
  const handleRevokeSingle = async () => {
    if (!singleRevokeTarget) return;
    setIsRevokingSingle(true);
    try {
      await apiClient.delete(`/api/v1/users/${singleRevokeTarget.id}`);
      toast.success(`Access revoked for ${singleRevokeTarget.name}.`);
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
      setSelectedIds((prev) => prev.filter((id) => id !== singleRevokeTarget.id));
      setSingleRevokeTarget(null);
    } catch {
      toast.error('Failed to revoke access.');
    } finally {
      setIsRevokingSingle(false);
    }
  };

  // Renders role badge styling for staff cards
  const renderRoleBadge = (role) => {
    switch (role) {
      case 'Owner':
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">{role}</Badge>;
      case 'Admin':
        return <Badge variant="default">{role}</Badge>;
      case 'Manager':
        return <Badge variant="secondary">{role}</Badge>;
      case 'Accountant':
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25">{role}</Badge>;
      case 'Marketing Expert':
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25">{role}</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  const updateParams = (updates) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === undefined ||
          val === null ||
          val === '' ||
          val === 'All' ||
          val === 'all' ||
          (key === 'page' && Number(val) === 1)
        ) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      });
      return next;
    });
  };

  useEffect(() => {
    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== (searchParams.get('q') || '')) {
        updateParams({ q: trimmed, page: 1 });
        setSelectedIds([]);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const handleRoleFilter = (v) => {
    updateParams({ role: v ?? 'All', page: 1 });
    setSelectedIds([]);
  };

  const handlePageChange = (newPage) => {
    updateParams({ page: newPage });
    setSelectedIds([]);
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      toast.error(t('common.required'));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.post('/api/v1/users', {
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword.trim() || undefined,
        role: newUserRole,
        receiveEmailNotifications: newUserGetMail,
        domain: window.location.origin,
      });

      if (response.data?.emailSent === false) {
        toast.warning(response.data?.message || 'User created, but email could not be sent.');
      } else {
        toast.success(response.data?.message || t('common.saved'));
      }
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
      setIsInviteOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserRole('Marketing Expert');
      setNewUserGetMail(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      await Promise.all(
        selectedIds.map((id) => apiClient.delete(`/api/v1/users/${id}`))
      );
      toast.success(t('common.saved'));
      queryClient.invalidateQueries({ queryKey: ['system-users'] });
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')));
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title={t('admin.system_users')}
        actions={
          <>
            <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
          <DialogTrigger
            render={
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                {t('admin.add_user')}
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{t('admin.add_user')}</DialogTitle>
              <DialogDescription>
                {t('admin.title')}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleInviteUser} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{t('admin.user_name')}</label>
                <Input
                  required
                  placeholder="e.g. Sarah Smith"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{t('admin.user_email')}</label>
                <Input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">
                  {t('admin.password')} <span className="text-muted-foreground font-normal">({t('common.optional')})</span>
                </label>
                <Input
                  type="password"
                  placeholder={t('admin.password')}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">{t('admin.user_role')}</label>
                <Select value={newUserRole} onValueChange={(val) => setNewUserRole(val ?? 'Manager')}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('admin.user_role')} />
                  </SelectTrigger>
                  <SelectContent>
                    {isOwner && <SelectItem value="Owner">Owner</SelectItem>}
                    {isOwner && <SelectItem value="Admin">{t('admin.role_admin')}</SelectItem>}
                    <SelectItem value="Manager">{t('admin.role_manager')}</SelectItem>
                    <SelectItem value="Marketing Expert">{t('admin.role_marketing')}</SelectItem>
                    <SelectItem value="Accountant">{t('admin.role_accountant', 'Accountant')}</SelectItem>
                    <SelectItem value="Investor">Investor (Read-Only)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div className="space-y-0.5">
                  <label className="text-xs font-semibold cursor-pointer" htmlFor="new-user-mail">
                    {t('admin.get_mail', 'Get Mail')}
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    {t('admin.get_mail_desc', 'Receives new order (regular & custom) and contact form emails')}
                  </p>
                </div>
                <Switch
                  id="new-user-mail"
                  checked={newUserGetMail}
                  onCheckedChange={setNewUserGetMail}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="cancel" onClick={() => setIsInviteOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t('common.submitting') : t('common.submit')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
          </>
        }
      />
      
      <div className="flex flex-col sm:flex-row items-center gap-4 mb-4">
        <div className="relative flex-1 w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('common.search_placeholder')}
            className="pl-8 pr-8 h-9 text-xs"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-destructive hover:opacity-80 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {selectedIds.length > 0 && (
            <Button
              variant="destructive"
              onClick={() => setBulkDeleteOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" />
              {t('common.delete')} ({selectedIds.length})
            </Button>
          )}
          <Select value={roleFilter} onValueChange={handleRoleFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder={t('admin.user_role')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{t('common.all')}</SelectItem>
              <SelectItem value="Admin">{t('admin.role_admin')}</SelectItem>
              <SelectItem value="Manager">{t('admin.role_manager')}</SelectItem>
              <SelectItem value="Marketing Expert">{t('admin.role_marketing')}</SelectItem>
                    <SelectItem value="Accountant">{t('admin.role_accountant', 'Accountant')}</SelectItem>
              <SelectItem value="Investor">Investor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className={styles.table.wrapper}>
        <ResponsiveDataTable
          rows={usersList}
          isLoading={isUsersLoading}
          isError={isUsersError}
          errorTitle="Failed to fetch system users"
          onRetry={refetchUsers}
          emptyTitle="No system users found"
          emptyDescription="No staff accounts match your current search or role filter."
          emptyFiltered={Boolean(debouncedSearch || roleFilter !== 'All')}
          onResetFilters={() => {
            setSearchInput('');
            updateParams({ q: '', role: 'All', page: 1 });
          }}
          renderMobileCard={(staff) => {
            const isInactive = staff.isActive === false || staff.status !== 'Active';
            const mailEnabled = !isInactive && Boolean(staff.receiveEmailNotifications);
            const canToggleMail = !isInactive && (canManageStaff(staff) || staff.id === currentUser?.id);
            const checked = selectedIds.includes(staff.id);
            return (
              <MobileRecordCard key={staff.id} selected={checked}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      className="mt-1 rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 shrink-0 cursor-pointer"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds([...selectedIds, staff.id]);
                        else setSelectedIds(selectedIds.filter((id) => id !== staff.id));
                      }}
                    />
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarImage src={staff.avatar} alt={staff.name} />
                      <AvatarFallback>{staff.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-foreground truncate">{staff.name}</div>
                      <p className="text-xs text-muted-foreground truncate">{staff.email}</p>
                    </div>
                  </div>
                  {renderRoleBadge(staff.role)}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Active</span>
                    <Switch
                      checked={staff.status === 'Active'}
                      onCheckedChange={() => handleToggleStaffStatus(staff.id, staff.status)}
                      disabled={toggling === staff.id || !canManageStaff(staff) || staff.id === currentUser?.id}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Get Mail</span>
                    <Switch
                      checked={mailEnabled}
                      onCheckedChange={() => !isInactive && handleToggleStaffMail(staff.id, mailEnabled)}
                      disabled={togglingMail === staff.id || !canToggleMail}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-border/60">
                  <span className="text-[11px] text-muted-foreground">{formatDateTime(staff.lastLogin)}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {staff.status !== 'Active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs"
                        disabled={resendingInvite === staff.id}
                        onClick={() => handleResendStaffInvite(staff.id, staff.name)}
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Invite
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-8 gap-1 px-2 text-xs"
                      disabled={!canManageStaff(staff) && staff.id !== currentUser?.id}
                      onClick={() => setEditTarget(staff)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {currentUser?.role === 'Owner' && !['Owner', 'Admin'].includes(staff.role) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs"
                        onClick={() => setAccessTarget(staff)}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Access
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 px-2 text-xs"
                      disabled={!canManageStaff(staff)}
                      onClick={() => setResetPasswordTarget(staff)}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Reset
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      disabled={!canManageStaff(staff) || staff.id === currentUser?.id}
                      onClick={() => setSingleRevokeTarget(staff)}
                      title="Revoke Access"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </MobileRecordCard>
            );
          }}
          renderTable={() => (
            <div className="overflow-x-auto">
              <SystemUsersTable
                searchQuery={debouncedSearch}
                roleFilter={roleFilter}
                page={currentPage}
                onTotalPagesChange={setTotalPages}
                selectedIds={selectedIds}
                onSelectedIdsChange={setSelectedIds}
              />
            </div>
          )}
        />

        {totalPages > 1 && (
          <div className="py-3 border-t">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) {
                        handlePageChange(currentPage - 1);
                      }
                    }}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>

                {Array.from({ length: totalPages }).map((_, i) => {
                  const pageNum = i + 1;
                  const showPage =
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    Math.abs(pageNum - currentPage) <= 1;

                  if (!showPage) {
                    if (pageNum === 2 || pageNum === totalPages - 1) {
                      return (
                        <PaginationItem key={`ellipsis-${pageNum}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      );
                    }
                    return null;
                  }

                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        href="#"
                        isActive={currentPage === pageNum}
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(pageNum);
                        }}
                        className="cursor-pointer"
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage < totalPages) {
                        handlePageChange(currentPage + 1);
                      }
                    }}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
        isDeleting={isBulkDeleting}
        title={t('common.delete')}
        description={`${t('common.confirm_delete')} (${selectedIds.length})`}
      />

      <ConfirmDeleteDialog
        open={Boolean(singleRevokeTarget)}
        onOpenChange={(open) => !open && setSingleRevokeTarget(null)}
        onConfirm={handleRevokeSingle}
        isDeleting={isRevokingSingle}
        title="Revoke Access"
        description={`Are you sure you want to revoke access for ${singleRevokeTarget?.name ?? ''}?`}
      />
      <EditUserDialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => !open && setEditTarget(null)}
        user={editTarget}
        currentUser={currentUser}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['system-users'] })}
      />
      <UserAccessDialog
        open={Boolean(accessTarget)}
        onOpenChange={(open) => !open && setAccessTarget(null)}
        user={accessTarget}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['system-users'] })}
      />
      <ResetPasswordDialog
        open={Boolean(resetPasswordTarget)}
        onOpenChange={(open) => !open && setResetPasswordTarget(null)}
        user={resetPasswordTarget}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['system-users'] })}
      />
    </div>
  );
};

export default UsersPage;
