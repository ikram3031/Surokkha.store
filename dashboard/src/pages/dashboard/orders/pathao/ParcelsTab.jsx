import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, FileUp, MoreHorizontal, ShieldAlert, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { CancelPathaoParcelButton } from '@/components/dashboard/orders/pathaoParcel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';
import { SiteBadge } from '@/components/common/SiteBadge';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/error-handler';
import { formatDateTime } from '@/utils/dateHelper';
import InvoiceImportDialog from './InvoiceImportDialog';
import { money, SETTLEMENT_META, ORDER_STATUS_META, CATEGORY_META } from './pathaoUtils';

const GROUPS = [{ value: 'all', label: 'All' }, ...Object.entries(CATEGORY_META).map(([value, meta]) => ({ value, label: meta.label }))];

const LIMIT = 25;

// Renders the Pathao parcels table and mobile cards with filtering, settlement actions, and invoice import
const ParcelsTab = ({ range }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const group = CATEGORY_META[searchParams.get('category')] ? searchParams.get('category') : 'all';
  const setGroup = (value) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === 'all') next.delete('category');
      else next.set('category', value);
      return next;
    });
  const [settlement, setSettlement] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pathao-parcels', { group, settlement, search, page, range }],
    queryFn: async () => {
      const params = { page, limit: LIMIT, ...range };
      if (group !== 'all') params.category = group;
      if (settlement !== 'all') params.settlement = settlement;
      if (search) params.search = search;
      return (await apiClient.get('/api/v1/courier/pathao/parcels', { params })).data?.data;
    },
    keepPreviousData: true,
  });

  const settlementMutation = useMutation({
    mutationFn: async ({ id, status }) => (await apiClient.patch(`/api/v1/courier/pathao/parcels/${id}/settlement`, { status })).data,
    onSuccess: () => {
      toast.success('Settlement updated');
      queryClient.invalidateQueries({ queryKey: ['pathao-parcels'] });
      queryClient.invalidateQueries({ queryKey: ['pathao-summary'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update settlement')),
  });

  const spamMutation = useMutation({
    mutationFn: async ({ phone, email }) => (await apiClient.post('/api/v1/orders/spam', { phone, email })).data,
    onSuccess: () => {
      toast.success('Added to spam list');
      queryClient.invalidateQueries({ queryKey: ['spam-list'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to add to spam list')),
  });

  const items = data?.items || [];
  const canSeeMoney = Boolean(data?.canSeeMoney);
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <Card className="border border-border/80 shadow-sm min-w-0">
      <CardContent className="p-4 space-y-3 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2 justify-between">
          <div className="flex flex-wrap gap-1.5">
            {GROUPS.map((g) => (
              <Button
                key={g.value}
                type="button"
                size="sm"
                variant={group === g.value ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => resetPage(setGroup)(g.value)}
              >
                {g.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form
              className="relative w-full sm:w-auto"
              onSubmit={(e) => {
                e.preventDefault();
                resetPage(setSearch)(searchInput.trim());
              }}
            >
              <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Order, consignment, name, phone" className="pl-8 pr-8 w-full sm:w-64" />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput('');
                    resetPage(setSearch)('');
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </form>
            {canSeeMoney && (
              <>
                <Select value={settlement} onValueChange={resetPage(setSettlement)}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Settlement" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All settlements</SelectItem>
                    {['pending', 'invoiced', 'settled', 'disputed'].map((s) => (
                      <SelectItem key={s} value={s}>{SETTLEMENT_META[s].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="secondary" className="cursor-pointer w-full sm:w-auto" onClick={() => setImportOpen(true)}>
                  <FileUp className="h-4 w-4 mr-1.5" />
                  Import invoice
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="rounded-md border overflow-hidden">
          <ResponsiveDataTable
            rows={items}
            isLoading={isLoading}
            isError={isError}
            errorDescription="Failed to load Pathao parcels."
            onRetry={refetch}
            emptyTitle="No Pathao parcels found"
            emptyDescription="No Pathao consignments match your current filters."
            renderMobileCard={(p) => {
              const s = p.settlement || {};
              const meta = SETTLEMENT_META[s.status] || SETTLEMENT_META.none;
              const codVal = s.status && s.status !== 'none' ? s.collectedAmount : p.amountToCollect;
              const chargeVal = s.status && s.status !== 'none' ? s.totalCharge : p.actualDeliveryFee ?? p.deliveryFee;
              return (
                <MobileRecordCard key={p.id} onClick={() => navigate(`/dashboard/orders/${p.id}`)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-foreground">#{p.orderNumber}</span>
                      <SiteBadge orderNumber={p.orderNumber} />
                      <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${ORDER_STATUS_META[p.orderStatus] || 'bg-muted text-muted-foreground'}`}>
                        {p.orderStatus}
                      </span>
                    </div>
                    <span className={`rounded px-1.5 py-0.5 text-[11px] whitespace-nowrap ${p.needsAttention ? 'bg-amber-500/15 text-amber-600 font-medium' : 'bg-muted text-foreground'}`}>
                      {p.courierStatus || '—'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{p.customerName}</div>
                      <div className="font-mono text-muted-foreground">{p.customerPhone}{p.district ? ` · ${p.district}` : ''}</div>
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">Consignment: {p.consignmentId || '—'}</div>
                    </div>
                    {canSeeMoney && (
                      <div className="shrink-0 text-right space-y-0.5">
                        <div className="font-semibold tabular-nums text-foreground">COD {money(codVal)}</div>
                        <div className="text-[11px] tabular-nums text-muted-foreground">Charge {money(chargeVal)}</div>
                        <div className="text-[11px] font-medium tabular-nums text-foreground">
                          Payout {s.status && s.status !== 'none' ? money(s.netPayout) : '—'}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      {canSeeMoney && (
                        <span className={`rounded px-1.5 py-0.5 text-[11px] whitespace-nowrap ${meta.className}`}>{meta.label}</span>
                      )}
                      <span className="text-[11px] text-muted-foreground">{formatDateTime(p.dispatchedAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CancelPathaoParcelButton
                        order={{ orderNumber: p.orderNumber, courier: { provider: 'pathao', consignmentId: p.consignmentId, orderStatus: p.courierStatus, orderStatusSlug: p.courierStatusSlug } }}
                        className="h-7 px-2 text-[11px]"
                      />
                      {canSeeMoney && (
                        <DropdownMenu>
                          <DropdownMenuTrigger render={
                            <Button type="button" variant="outline" size="sm" className="h-7 w-7 p-0 cursor-pointer" aria-label="Settlement actions">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          } />
                          <DropdownMenuContent align="end" className="text-xs">
                            {['settled', 'disputed', 'invoiced', 'pending']
                              .filter((status) => status !== s.status)
                              .map((status) => (
                                <DropdownMenuItem key={status} className="cursor-pointer" onClick={() => settlementMutation.mutate({ id: p.id, status })}>
                                  Mark as {SETTLEMENT_META[status].label.toLowerCase()}
                                </DropdownMenuItem>
                              ))}
                            <DropdownMenuItem
                              className="cursor-pointer text-destructive focus:text-destructive"
                              onClick={() => {
                                if (!p.customerPhone && !p.customerEmail) {
                                  toast.error('No phone or email on this order to block');
                                  return;
                                }
                                if (confirm(`Block ${p.customerName || 'this customer'} (${p.customerPhone || p.customerEmail}) from placing future orders?`)) {
                                  spamMutation.mutate({ phone: p.customerPhone, email: p.customerEmail });
                                }
                              }}
                            >
                              <ShieldAlert className="h-3.5 w-3.5 mr-1.5" />
                              Mark as spam
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </MobileRecordCard>
              );
            }}
            renderTable={() => (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Consignment</TableHead>
                    <TableHead>Pathao status</TableHead>
                    <TableHead>Dispatched</TableHead>
                    {canSeeMoney && (
                      <>
                        <TableHead className="text-right">COD</TableHead>
                        <TableHead className="text-right">Charge</TableHead>
                        <TableHead className="text-right">Payout</TableHead>
                        <TableHead>Settlement</TableHead>
                        <TableHead />
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((p) => {
                    const s = p.settlement || {};
                    const meta = SETTLEMENT_META[s.status] || SETTLEMENT_META.none;
                    return (
                      <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/dashboard/orders/${p.id}`)}>
                        <TableCell>
                          <div className="font-medium">#{p.orderNumber}</div>
                          <span className={`inline-block mt-0.5 rounded px-1.5 py-0.5 text-[11px] capitalize ${ORDER_STATUS_META[p.orderStatus] || 'bg-muted text-muted-foreground'}`}>
                            {p.orderStatus}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{p.customerName}</div>
                          <div className="text-xs text-muted-foreground">{p.customerPhone}{p.district ? ` · ${p.district}` : ''}</div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{p.consignmentId}</TableCell>
                        <TableCell>
                          <span className={p.needsAttention ? 'text-amber-600 font-medium' : ''}>{p.courierStatus || '—'}</span>
                          {p.lastEventAt && <div className="text-[11px] text-muted-foreground">{formatDateTime(p.lastEventAt)}</div>}
                          <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                            <CancelPathaoParcelButton
                              order={{ orderNumber: p.orderNumber, courier: { provider: 'pathao', consignmentId: p.consignmentId, orderStatus: p.courierStatus, orderStatusSlug: p.courierStatusSlug } }}
                              className="h-7 px-2 text-[11px]"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">{formatDateTime(p.dispatchedAt)}</TableCell>
                        {canSeeMoney && (
                          <>
                            <TableCell className="text-right tabular-nums">{money(s.status && s.status !== 'none' ? s.collectedAmount : p.amountToCollect)}</TableCell>
                            <TableCell className="text-right tabular-nums">{money(s.status && s.status !== 'none' ? s.totalCharge : p.actualDeliveryFee ?? p.deliveryFee)}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {s.status && s.status !== 'none' ? money(s.netPayout) : '—'}
                              {s.status && s.status !== 'none' && s.isEstimated && <div className="text-[10px] text-muted-foreground font-normal">estimated</div>}
                            </TableCell>
                            <TableCell>
                              <span className={`rounded px-1.5 py-0.5 text-[11px] whitespace-nowrap ${meta.className}`}>{meta.label}</span>
                              {s.invoiceId && <div className="text-[10px] text-muted-foreground mt-0.5">{s.invoiceId}</div>}
                            </TableCell>
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <DropdownMenu>
                                <DropdownMenuTrigger render={
                                  <Button type="button" variant="ghost" className="h-8 w-8 p-0 cursor-pointer" aria-label="Settlement actions">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                } />
                                <DropdownMenuContent align="end" className="text-xs">
                                  {['settled', 'disputed', 'invoiced', 'pending']
                                    .filter((status) => status !== s.status)
                                    .map((status) => (
                                      <DropdownMenuItem key={status} className="cursor-pointer" onClick={() => settlementMutation.mutate({ id: p.id, status })}>
                                        Mark as {SETTLEMENT_META[status].label.toLowerCase()}
                                      </DropdownMenuItem>
                                    ))}
                                  <DropdownMenuItem
                                    className="cursor-pointer text-destructive focus:text-destructive"
                                    onClick={() => {
                                      if (!p.customerPhone && !p.customerEmail) {
                                        toast.error('No phone or email on this order to block');
                                        return;
                                      }
                                      if (confirm(`Block ${p.customerName || 'this customer'} (${p.customerPhone || p.customerEmail}) from placing future orders?`)) {
                                        spamMutation.mutate({ phone: p.customerPhone, email: p.customerEmail });
                                      }
                                    }}
                                  >
                                    <ShieldAlert className="h-3.5 w-3.5 mr-1.5" />
                                    Mark as spam
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>{data?.total ?? 0} parcel(s)</span>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span>Page {page} / {totalPages}</span>
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </CardContent>
      {canSeeMoney && <InvoiceImportDialog open={importOpen} onOpenChange={setImportOpen} />}
    </Card>
  );
};

export default ParcelsTab;
