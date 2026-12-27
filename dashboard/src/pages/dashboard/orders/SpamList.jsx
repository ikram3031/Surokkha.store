import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { ShieldAlert, Trash2, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowActions, TableCheckbox, TableBulkBar, useTableSelection } from '@/components/ui/table-v2';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { getApiErrorMessage } from '@/lib/error-handler';
import { PageHeader } from '@/components/ui/page-header';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';

export default function SpamList() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const limit = 20;
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');

  // Debounced search, resets to page 1
  useEffect(() => {
    const handler = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch spam list
  const { data, isLoading, isError } = useQuery({
    queryKey: ['spam-list', page, q],
    queryFn: async () => {
      const params = { page, limit };
      if (q) params.q = q;
      const res = await apiClient.get('/api/v1/orders/spam/list', { params });
      return res.data;
    },
    keepPreviousData: true,
  });

  const list = data?.data || [];
  const pagination = data?.pagination;

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/api/v1/orders/spam/${id}`);
    },
    onSuccess: () => {
      toast.success(t('spam.deleted_success', 'Spam entry deleted successfully'));
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['spam-list'] });
    },
    onError: (error) => {
      toast.error(t('spam.deleted_error', 'Failed to delete spam entry'));
      console.error(error);
    }
  });

  // Manual add dialog
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const addMutation = useMutation({
    mutationFn: async (payload) => {
      await apiClient.post('/api/v1/orders/spam', payload);
    },
    onSuccess: () => {
      toast.success(t('spam.added_success', 'Added to spam list'));
      queryClient.invalidateQueries({ queryKey: ['spam-list'] });
      setIsAddOpen(false);
      setNewPhone('');
      setNewEmail('');
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t('spam.added_error', 'Failed to add to spam list')));
    },
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const phone = newPhone.trim();
    const email = newEmail.trim();
    if (!phone && !email) {
      toast.error(t('spam.phone_or_email_required', 'Enter a phone number or email'));
      return;
    }
    addMutation.mutate({ phone, email });
  };

  // Opens confirmation dialog before removing an entry from the spam blocklist
  const handleDelete = (entry) => {
    setDeleteTarget(entry);
  };

  const selection = useTableSelection(list, (e) => e._id || e.id);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      const results = await Promise.allSettled(
        selection.selected.map((id) => apiClient.delete(`/api/v1/orders/spam/${id}`))
      );
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed) toast.error(`${failed} entr${failed === 1 ? 'y' : 'ies'} could not be removed`);
      else toast.success(t('spam.bulk_deleted', 'Selected entries removed'));
      selection.clear();
      queryClient.invalidateQueries({ queryKey: ['spam-list'] });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return (
    <div className="page-container flex-1 space-y-4 p-2 sm:p-3 md:p-4">
      <PageHeader
        back={false}
        title={t('nav.spam_list', 'Spam List')}
        description={t('spam.subtitle', 'Manage blocked phone numbers and emails prevented from placing orders.')}
        actions={
          <>
            <Button type="button" onClick={() => setIsAddOpen(true)} className="gap-1.5 cursor-pointer">
          <Plus className="h-4 w-4" />
          {t('spam.add_new', 'Add New')}
        </Button>
          </>
        }
      />

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{t('spam.add_title', 'Add to Spam List')}</DialogTitle>
              <DialogDescription>
                {t('spam.add_description', 'Orders from this phone number or email will be blocked. Fill in at least one.')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="spam-phone">{t('spam.phone', 'Phone')}</Label>
              <Input
                id="spam-phone"
                type="tel"
                placeholder="01XXXXXXXXX"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spam-email">{t('spam.email', 'Email')}</Label>
              <Input
                id="spam-email"
                type="email"
                placeholder="name@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="cancel" onClick={() => setIsAddOpen(false)} disabled={addMutation.isPending}>
                {t('common.cancel', 'Cancel')}
              </Button>
              <Button type="submit" disabled={addMutation.isPending} className="cursor-pointer">
                {addMutation.isPending ? t('common.saving', 'Saving...') : t('spam.add_new', 'Add New')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>{t('spam.blocked_entries', 'Blocked Entries')}</CardTitle>
          <CardDescription>
            {t('spam.blocked_description', 'These details are prevented from placing new orders.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative mb-3 w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t('spam.search', 'Phone or email...')}
              className="h-9 pl-8 pr-8 text-xs"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label={t('common.clear', 'Clear')}
                className="absolute right-2 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-destructive hover:bg-destructive/15"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <TableBulkBar
            count={selection.count}
            onDelete={() => setBulkDeleteOpen(true)}
            onClear={selection.clear}
            deleting={isBulkDeleting}
          />
          <div className="mt-3 rounded-md border overflow-hidden">
            <ResponsiveDataTable
              rows={list}
              isLoading={isLoading}
              isError={isError}
              errorDescription={t('common.error_loading', 'Error loading spam list.')}
              emptyTitle={t('spam.no_data', 'No spam entries found.')}
              emptyDescription={t('spam.no_data_desc', 'Blocked phone numbers and emails will appear here.')}
              renderMobileCard={(entry) => {
                const entryId = entry._id || entry.id;
                return (
                  <MobileRecordCard key={entryId} selected={selection.isSelected(entryId)}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <TableCheckbox
                          checked={selection.isSelected(entryId)}
                          onChange={(on) => selection.toggle(entryId, on)}
                        />
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-semibold text-foreground">{entry.phone || '—'}</p>
                          <p className="truncate text-xs text-muted-foreground">{entry.email || '—'}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDelete(entry)}
                        className="h-8 shrink-0 gap-1 border-destructive/40 px-2.5 text-xs text-destructive hover:bg-destructive/15 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('spam.unblock', 'Unblock')}
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '-'}
                    </div>
                  </MobileRecordCard>
                );
              }}
              renderTable={() => (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <TableCheckbox
                          checked={selection.allOnPage}
                          indeterminate={selection.someOnPage}
                          onChange={selection.togglePage}
                          label="Select all on page"
                        />
                      </TableHead>
                      <TableHead>{t('spam.email', 'Email')}</TableHead>
                      <TableHead>{t('spam.phone', 'Phone')}</TableHead>
                      <TableHead>{t('spam.date_added', 'Date Added')}</TableHead>
                      <TableHead className="w-[100px] text-right">{t('common.actions', 'Actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((entry) => {
                      const entryId = entry._id || entry.id;
                      return (
                        <TableRow
                          key={entryId}
                          data-state={selection.isSelected(entryId) ? 'selected' : undefined}
                        >
                          <TableCell>
                            <TableCheckbox
                              checked={selection.isSelected(entryId)}
                              onChange={(on) => selection.toggle(entryId, on)}
                            />
                          </TableCell>
                          <TableCell>
                            {entry.email ? (
                              <span className="text-sm text-foreground">{entry.email}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {entry.phone ? (
                              <span className="font-mono text-sm text-foreground">{entry.phone}</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {entry.createdAt ? new Date(entry.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <TableRowActions label={t('common.actions', 'Actions')}>
                              <DropdownMenuItem
                                variant="destructive"
                                className="cursor-pointer"
                                disabled={deleteMutation.isPending}
                                onClick={() => handleDelete(entry)}
                              >
                                <Trash2 /> {t('common.delete', 'Delete')}
                              </DropdownMenuItem>
                            </TableRowActions>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
              pagination={
                pagination && pagination.totalPages > 1 ? (
                  <div className="flex items-center justify-end space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      {t('common.previous', 'Previous')}
                    </Button>
                    <div className="text-sm text-muted-foreground">
                      {t('common.page', 'Page')} {page} {t('common.of', 'of')} {pagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      disabled={page === pagination.totalPages}
                    >
                      {t('common.next', 'Next')}
                    </Button>
                  </div>
                ) : null
              }
            />
          </div>
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id || deleteTarget.id)}
        isDeleting={deleteMutation.isPending}
        title={t('spam.confirm_delete', 'Are you sure you want to remove this from the spam list?')}
        description={`Unblock ${deleteTarget?.phone || deleteTarget?.email || 'this entry'} so they can place orders again.`}
      />

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
        isDeleting={isBulkDeleting}
        title={`Remove ${selection.count} entr${selection.count === 1 ? 'y' : 'ies'} from the spam list?`}
        description="These phone numbers and emails will be able to place orders again."
      />
    </div>
  );
}
