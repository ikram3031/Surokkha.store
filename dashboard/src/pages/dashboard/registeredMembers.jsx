import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Phone, Search, ShoppingBag, Trash2, UserCheck, X } from 'lucide-react';

import { apiClient } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  TableRowActions, TableCheckbox, TableBulkBar, useTableSelection,
} from '@/components/ui/table-v2';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { PageHeader } from '@/components/ui/page-header';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

const LIMIT = 15;

const formatMoney = (v) => `৳${Number(v || 0).toLocaleString('en-US')}`;
const formatDate = (v) =>
  v ? new Date(v).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '-';

// Accounts created on the storefront (the "members" collection), separate from the order-based Customers list
const RegisteredMembers = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const q = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(q);

  const updateParams = (updates) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, val]) => {
        if (!val || (key === 'page' && Number(val) === 1)) next.delete(key);
        else next.set(key, String(val));
      });
      return next;
    });

  useEffect(() => setSearchInput(q), [q]);

  // Debounced search, resets to page 1
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== q) updateParams({ q: trimmed, page: 1 });
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['registered-members', page, q],
    queryFn: async () => {
      const params = { page, limit: LIMIT };
      if (q) params.q = q;
      return (await apiClient.get('/api/v1/members', { params })).data;
    },
    keepPreviousData: true,
  });

  const list = data?.data || [];
  const meta = data?.meta || { total: 0, totalPages: 1 };

  const queryClient = useQueryClient();
  const selection = useTableSelection(list, (m) => m.id || m._id);
  const [deleteIds, setDeleteIds] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const results = await Promise.allSettled(deleteIds.map((id) => apiClient.delete(`/api/v1/members/${id}`)));
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed) toast.error(`${failed} member(s) could not be deleted`);
      else toast.success(t('members.deleted', 'Member(s) deleted'));
      selection.clear();
      queryClient.invalidateQueries({ queryKey: ['registered-members'] });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        icon={<UserCheck />}
        title={t('nav.members', 'Members')}
        description={<>{t('members.description', 'People who created an account on the website.')} · {t('common.showing', 'Showing')} {meta.total} {t('common.entries', 'entries')}</>}
      />

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder={t('members.search', 'Name, email or phone...')}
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
        onDelete={() => setDeleteIds(selection.selected)}
        onClear={selection.clear}
        deleting={isDeleting}
      />

      <div className="overflow-hidden rounded-xl border bg-card">
        <ResponsiveDataTable
          rows={list}
          isLoading={isLoading}
          isError={isError}
          errorDescription={t('members.error', 'Error loading members.')}
          onRetry={refetch}
          emptyTitle={t('members.empty', 'No members found.')}
          emptyDescription={t('members.empty_desc', 'No registered storefront members match your search.')}
          renderMobileCard={(m) => {
            const id = m.id || m._id;
            return (
              <MobileRecordCard
                key={id}
                selected={selection.isSelected(id)}
                onClick={() => navigate(`/dashboard/members/${id}`)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <TableCheckbox checked={selection.isSelected(id)} onChange={(on) => selection.toggle(id, on)} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{m.name}</p>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="truncate text-xs text-muted-foreground">{m.email}</span>
                        {m.isEmailVerified && (
                          <Badge variant="outline" className="text-[10px]">{t('members.verified', 'Verified')}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge variant={m.isActive === false ? 'secondary' : 'default'} className="shrink-0">
                    {m.isActive === false ? t('common.disabled', 'Inactive') : t('common.active', 'Active')}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 tabular-nums text-muted-foreground">
                    <ShoppingBag className="h-3.5 w-3.5" /> {m.totalOrders ?? 0} orders
                  </span>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatMoney(m.lifetimeSpent ?? m.totalOrderAmount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs" onClick={(e) => e.stopPropagation()}>
                  {m.phone ? (
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<a href={`tel:${m.phone}`} />}
                      className="h-8 gap-1 px-2.5 font-mono text-xs"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {m.phone}
                    </Button>
                  ) : (
                    <span className="text-muted-foreground">No phone</span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">{formatDate(m.createdAt)}</span>
                    <TableRowActions label={t('common.actions', 'Actions')}>
                      <DropdownMenuItem onClick={() => navigate(`/dashboard/members/${id}`)}>
                        <Eye className="size-4" /> {t('common.view', 'View')}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleteIds([id])}>
                        <Trash2 className="size-4" /> {t('common.delete', 'Delete')}
                      </DropdownMenuItem>
                    </TableRowActions>
                  </div>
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
                  <TableHead>{t('members.name', 'Name')}</TableHead>
                  <TableHead>{t('members.email', 'Email')}</TableHead>
                  <TableHead>{t('members.phone', 'Phone')}</TableHead>
                  <TableHead className="text-center">{t('members.orders', 'Orders')}</TableHead>
                  <TableHead className="text-right">{t('members.spent', 'Spent')}</TableHead>
                  <TableHead>{t('members.joined', 'Registered')}</TableHead>
                  <TableHead>{t('members.status', 'Status')}</TableHead>
                  <TableHead className="w-[60px] text-right">{t('common.actions', 'Actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((m) => {
                  const id = m.id || m._id;
                  return (
                    <TableRow
                      key={id}
                      className="cursor-pointer"
                      data-state={selection.isSelected(id) ? 'selected' : undefined}
                      onClick={() => navigate(`/dashboard/members/${id}`)}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <TableCheckbox checked={selection.isSelected(id)} onChange={(on) => selection.toggle(id, on)} />
                      </TableCell>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span>{m.email}</span>
                          {m.isEmailVerified && (
                            <Badge variant="outline" className="text-[10px]">{t('members.verified', 'Verified')}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{m.phone || '-'}</TableCell>
                      <TableCell className="text-center tabular-nums">{m.totalOrders ?? 0}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(m.lifetimeSpent ?? m.totalOrderAmount)}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(m.createdAt)}</TableCell>
                      <TableCell>
                        <Badge variant={m.isActive === false ? 'secondary' : 'default'}>
                          {m.isActive === false ? t('common.disabled', 'Inactive') : t('common.active', 'Active')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <TableRowActions label={t('common.actions', 'Actions')}>
                          <DropdownMenuItem onClick={() => navigate(`/dashboard/members/${id}`)}>
                            <Eye className="size-4" /> {t('common.view', 'View')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onClick={() => setDeleteIds([id])}>
                            <Trash2 className="size-4" /> {t('common.delete', 'Delete')}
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
            meta.totalPages > 1 ? (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) updateParams({ page: page - 1 });
                      }}
                      aria-disabled={page <= 1}
                      className={page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {Array.from({ length: meta.totalPages }).map((_, i) => {
                    const p = i + 1;
                    const showPage = p === 1 || p === meta.totalPages || Math.abs(p - page) <= 1;
                    if (!showPage) {
                      if (p === 2 || p === meta.totalPages - 1) {
                        return (
                          <PaginationItem key={`ellipsis-${p}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        );
                      }
                      return null;
                    }
                    return (
                      <PaginationItem key={p}>
                        <PaginationLink
                          href="#"
                          isActive={page === p}
                          onClick={(e) => {
                            e.preventDefault();
                            updateParams({ page: p });
                          }}
                          className="cursor-pointer"
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page < meta.totalPages) updateParams({ page: page + 1 });
                      }}
                      aria-disabled={page >= meta.totalPages}
                      className={page >= meta.totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null
          }
        />
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteIds)}
        onOpenChange={(open) => !open && setDeleteIds(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title={`Delete ${deleteIds?.length || 0} member(s)?`}
        description="Their website accounts will be removed. Orders stay."
      />
    </div>
  );
};

export default RegisteredMembers;
