import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  PlusCircle,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  DollarSign,
  Landmark,
  Calendar,
  CreditCard,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  CornerDownLeft,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { useInvestments } from '@/hooks/use-investments';
import { useInvestors } from '@/hooks/use-investors';
import { DateRangeFilter } from '@/components/dashboard/accounts/DateRangeFilter';
import { ReturnInvestmentModal } from '@/components/dashboard/accounts/ReturnInvestmentModal';
import { toast } from 'sonner';
import { PageHeader } from '@/components/ui/page-header';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';

const formatCurrency = (val) => {
  const n = Number(val) || 0;
  return `৳${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export const InvestmentsListPage = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialInvestorId = searchParams.get('investorId') || 'All';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [investorFilter, setInvestorFilter] = useState(initialInvestorId);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '', preset: 'all' });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal States
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [editingInv, setEditingInv] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [profitTarget, setProfitTarget] = useState(null);
  const [profitForm, setProfitForm] = useState({ amount: '', date: new Date().toISOString().slice(0, 10), paymentMethod: 'Bank Transfer', notes: '' });

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    investorId: '',
    investorName: '',
    takenAmount: '',
    returnedAmount: '0',
    takenDate: new Date().toISOString().slice(0, 10),
    returnedDate: '',
    paymentMethod: 'Bank Transfer',
    status: 'Active',
    profitEnabled: false,
    profitType: 'percentage',
    profitValue: '',
    profitRecurring: false,
    notes: '',
  });

  const { allInvestors = [] } = useInvestors();

  const {
    investments = [],
    summary = { totalTaken: 0, totalReturned: 0, netOutstanding: 0 },
    meta = { totalPages: 1, total: 0 },
    isLoading,
    refetch,
    addInvestment,
    updateInvestment,
    recordReturn,
    recordProfit,
    isRecordingProfit,
    deleteInvestment,
    bulkUpdateInvestments,
    bulkDeleteInvestments,
    isAdding,
    isUpdating,
    isDeleting,
    isBulkUpdating,
    isBulkDeleting,
  } = useInvestments({
    search: searchQuery || undefined,
    status: statusFilter !== 'All' ? statusFilter : undefined,
    investorId: investorFilter !== 'All' ? investorFilter : undefined,
    startDate: dateRange.startDate || undefined,
    endDate: dateRange.endDate || undefined,
    page: currentPage,
    limit: 15,
  });

  useEffect(() => {
    if (initialInvestorId && initialInvestorId !== 'All') {
      setInvestorFilter(initialInvestorId);
    }
  }, [initialInvestorId]);

  const totalPages = meta?.totalPages || 1;

  const isAllPageSelected = investments.length > 0 && investments.every((inv) => selectedIds.includes(inv.id));

  const handleSelectAll = (checked) => {
    if (checked) {
      const pageIds = investments.map((inv) => inv.id);
      setSelectedIds(Array.from(new Set([...selectedIds, ...pageIds])));
    } else {
      const pageIds = investments.map((inv) => inv.id);
      setSelectedIds(selectedIds.filter((id) => !pageIds.includes(id)));
    }
  };

  const handleBulkStatusChange = async (targetStatus) => {
    if (!targetStatus || targetStatus === 'placeholder' || selectedIds.length === 0) return;
    try {
      if (bulkUpdateInvestments) {
        await bulkUpdateInvestments({ ids: selectedIds, status: targetStatus });
      } else {
        await Promise.all(selectedIds.map((id) => updateInvestment({ id, status: targetStatus })));
      }
      setSelectedIds([]);
      if (refetch) refetch();
    } catch {
      toast.error('Failed to update investments');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      if (bulkDeleteInvestments) {
        await bulkDeleteInvestments(selectedIds);
      } else {
        await Promise.all(selectedIds.map((id) => deleteInvestment(id)));
      }
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      if (refetch) refetch();
    } catch {
      toast.error('Failed to delete selected investments');
    }
  };

  const handleOpenAdd = () => {
    setEditingInv(null);
    const firstInvestor = allInvestors[0];
    setFormData({
      investorId: firstInvestor ? firstInvestor.id : '',
      investorName: firstInvestor ? firstInvestor.name : '',
      takenAmount: '',
      returnedAmount: '0',
      takenDate: new Date().toISOString().slice(0, 10),
      returnedDate: '',
      paymentMethod: 'Bank Transfer',
      status: 'Active',
      profitEnabled: false,
      profitType: 'percentage',
      profitValue: '',
      profitRecurring: false,
      notes: '',
    });
    setAddModalOpen(true);
  };

  const handleOpenEdit = (inv) => {
    setEditingInv(inv);
    setFormData({
      investorId: inv.investorId,
      investorName: inv.investorName,
      takenAmount: String(inv.takenAmount || ''),
      returnedAmount: String(inv.returnedAmount || '0'),
      takenDate: inv.takenDate || '',
      returnedDate: inv.returnedDate || '',
      paymentMethod: inv.paymentMethod || 'Bank Transfer',
      status: inv.status || 'Active',
      profitEnabled: !!inv.profitShare?.enabled,
      profitType: inv.profitShare?.type || 'percentage',
      profitValue: inv.profitShare?.value ? String(inv.profitShare.value) : '',
      profitRecurring: !!inv.profitShare?.recurring,
      notes: inv.notes || '',
    });
    setAddModalOpen(true);
  };

  const handleSelectInvestor = (id) => {
    const inv = allInvestors.find((i) => i.id === id);
    if (inv) {
      setFormData((prev) => ({
        ...prev,
        investorId: inv.id,
        investorName: inv.name,
      }));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.investorId) {
      toast.error('Please select an investor');
      return;
    }
    const taken = Number(formData.takenAmount);
    if (!formData.takenAmount || isNaN(taken) || taken <= 0) {
      toast.error('Please enter a valid taken investment amount');
      return;
    }

    const profitValue = Number(formData.profitValue);
    if (formData.profitEnabled && (!formData.profitValue || isNaN(profitValue) || profitValue <= 0)) {
      toast.error('Please enter a valid profit share value');
      return;
    }
    if (formData.profitEnabled && formData.profitType === 'percentage' && profitValue > 100) {
      toast.error('Profit percentage cannot exceed 100');
      return;
    }

    const payload = {
      investorId: formData.investorId,
      takenAmount: taken,
      returnedAmount: Number(formData.returnedAmount) || 0,
      takenDate: formData.takenDate || new Date().toISOString().slice(0, 10),
      returnedDate: formData.returnedDate || null,
      paymentMethod: formData.paymentMethod || 'Bank Transfer',
      status: formData.status ? formData.status.toLowerCase() : 'active',
      profitShare: {
        enabled: formData.profitEnabled,
        type: formData.profitType,
        value: formData.profitEnabled ? profitValue : 0,
        recurring: formData.profitEnabled && formData.profitRecurring,
      },
      notes: formData.notes ? formData.notes.trim() : '',
    };

    try {
      if (editingInv) {
        await updateInvestment({ id: editingInv.id, ...payload });
      } else {
        await addInvestment(payload);
      }
      setAddModalOpen(false);
    } catch {
      // Toast error is handled by mutation onError
    }
  };


  const handleOpenProfit = (inv) => {
    setProfitTarget(inv);
    setProfitForm({
      amount: inv.profit?.due > 0 ? String(inv.profit.due) : '',
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: inv.paymentMethod || 'Bank Transfer',
      notes: '',
    });
  };

  const handleSaveProfit = async (e) => {
    e.preventDefault();
    const amount = Number(profitForm.amount);
    if (!profitForm.amount || isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid profit amount');
      return;
    }
    try {
      await recordProfit({ id: profitTarget.id, ...profitForm, amount });
      setProfitTarget(null);
    } catch {
      // Toast error is handled by mutation onError
    }
  };

  const describeProfitShare = (share) => {
    if (!share?.enabled) return null;
    const rate = share.type === 'percentage' ? `${share.value}%` : formatCurrency(share.value);
    return `${rate} ${share.recurring ? '/ month' : 'one-time'}`;
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteInvestment(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete investment');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Returned':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 gap-1" variant="outline">
            <CheckCircle2 className="h-3 w-3" /> Returned
          </Badge>
        );
      case 'Active':
        return (
          <Badge className="bg-purple-500/15 text-purple-600 border-purple-500/30 gap-1" variant="outline">
            <TrendingUp className="h-3 w-3" /> Active
          </Badge>
        );
      case 'Partial':
        return (
          <Badge className="bg-blue-500/15 text-blue-600 border-blue-500/30 gap-1" variant="outline">
            <AlertCircle className="h-3 w-3" /> Partial Return
          </Badge>
        );
      case 'Pending':
        return (
          <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30 gap-1" variant="outline">
            <Clock className="h-3 w-3" /> Pending
          </Badge>
        );
      default:
        return (
          <Badge className="bg-muted text-muted-foreground" variant="outline">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title={t('accounts.investments_title', 'Investments Portfolio')}
        description={t('accounts.investments_subtitle', 'Track all capital tranches taken, repayment terms, and return status.')}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={() => {
                setReturnTarget(null);
                setReturnModalOpen(true);
              }}
              variant="outline"
              className="h-9 text-xs gap-1.5 shadow-sm border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
            >
              <CornerDownLeft className="w-4 h-4" />
              <span>{t('accounts.return_investment_btn', 'Return Investment')}</span>
            </Button>

            <Button
              onClick={handleOpenAdd}
              className="h-9 text-xs gap-1.5 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('accounts.add_investment_btn', 'Add Investment')}</span>
            </Button>
          </div>
        }
      />

      {/* KPI Stats Mini-cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Total Taken Capital</p>
            <p className="text-xl font-bold tracking-tight tabular-nums text-foreground mt-0.5">{formatCurrency(summary.totalTaken)}</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Landmark className="h-4 w-4" />
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Returned Capital</p>
            <p className="text-xl font-bold tracking-tight tabular-nums text-emerald-600 mt-0.5">{formatCurrency(summary.totalReturned)}</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="bg-card border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Net Outstanding Due</p>
            <p className="text-xl font-bold tracking-tight tabular-nums text-purple-600 mt-0.5">{formatCurrency(summary.netOutstanding)}</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-3 p-4 border-b bg-muted/20 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by investor name, ID, notes..."
              className="pl-9 h-9 text-xs"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
                setSelectedIds([]);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length === 0 ? (
              <>
                <Select
                  value={investorFilter}
                  onValueChange={(v) => {
                    setInvestorFilter(v || 'All');
                    setCurrentPage(1);
                    setSelectedIds([]);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs w-[170px]">
                    <span className="truncate">
                      Investor: {investorFilter === 'All' ? 'All' : (allInvestors.find((i) => i.id === investorFilter)?.name || '—')}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Investors</SelectItem>
                    {allInvestors.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={statusFilter}
                  onValueChange={(v) => {
                    setStatusFilter(v || 'All');
                    setCurrentPage(1);
                    setSelectedIds([]);
                  }}
                >
                  <SelectTrigger className="h-9 text-xs w-[150px]">
                    <span className="truncate">Status: {statusFilter === 'All' ? 'All' : statusFilter}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Status</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Partial">Partial Return</SelectItem>
                    <SelectItem value="Returned">Returned</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                  </SelectContent>
                </Select>

                <DateRangeFilter
                  value={dateRange.preset}
                  onChange={(range) => {
                    setDateRange(range);
                    setCurrentPage(1);
                    setSelectedIds([]);
                  }}
                />
              </>
            ) : (
              <>
                <span className="text-xs font-semibold text-muted-foreground mr-1">
                  {selectedIds.length} selected:
                </span>
                <Select value="placeholder" onValueChange={handleBulkStatusChange}>
                  <SelectTrigger className="h-9 text-xs w-[140px] border-purple-500/30 bg-purple-500/5 text-purple-600 dark:text-purple-400">
                    <SelectValue placeholder="Bulk Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placeholder" disabled className="hidden">
                      Bulk Status
                    </SelectItem>
                    <SelectItem value="Active">Mark as Active</SelectItem>
                    <SelectItem value="Partial">Mark as Partial</SelectItem>
                    <SelectItem value="Returned">Mark as Returned</SelectItem>
                    <SelectItem value="Pending">Mark as Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => setBulkDeleteOpen(true)}
                  className="h-9 w-9 shrink-0 cursor-pointer"
                  title="Delete Selected"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Table */}
        <ResponsiveDataTable
          rows={investments}
          isLoading={isLoading}
          emptyTitle="No investment records found"
          emptyDescription="No investment records found matching your filters."
          emptyFiltered={Boolean(searchQuery || statusFilter !== 'All' || investorFilter !== 'All' || dateRange.preset !== 'all')}
          onResetFilters={() => {
            setSearchQuery('');
            setStatusFilter('All');
            setInvestorFilter('All');
            setDateRange({ startDate: '', endDate: '', preset: 'all' });
            setCurrentPage(1);
          }}
          renderMobileCard={(inv) => {
            const taken = Number(inv.takenAmount) || 0;
            const returned = Number(inv.returnedAmount) || 0;
            const outstanding = Math.max(0, taken - returned);
            const checked = selectedIds.includes(inv.id);
            return (
              <MobileRecordCard key={inv.id} selected={checked}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      className="mt-0.5 rounded border-gray-300 text-purple-600 focus:ring-purple-500 h-4 w-4 shrink-0 cursor-pointer"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds([...selectedIds, inv.id]);
                        else setSelectedIds(selectedIds.filter((id) => id !== inv.id));
                      }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-foreground truncate">{inv.investorName}</div>
                      <p className="text-[11px] font-mono text-muted-foreground truncate">
                        {String(inv.did || inv.id).toUpperCase()} · {inv.takenDate || '—'}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(inv.status)}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Taken</span>
                    <span className="font-bold font-mono tabular-nums text-foreground">{formatCurrency(taken)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Returned</span>
                    <span className="font-semibold font-mono tabular-nums text-emerald-600">{formatCurrency(returned)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-muted-foreground block">Outstanding</span>
                    <span className="font-bold font-mono tabular-nums text-purple-600">{formatCurrency(outstanding)}</span>
                  </div>
                </div>

                {inv.profitShare?.enabled && (
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] px-1">
                    <span className="text-muted-foreground">Profit ({describeProfitShare(inv.profitShare)}):</span>
                    <span className="font-semibold font-mono tabular-nums text-amber-600">Due {formatCurrency(inv.profit.due)}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-border/60">
                  <Badge variant="outline" className="text-[10px] bg-muted/40">
                    {inv.paymentMethod}
                  </Badge>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {outstanding > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs text-emerald-600 border-emerald-500/30"
                        onClick={() => {
                          setReturnTarget(inv);
                          setReturnModalOpen(true);
                        }}
                      >
                        <CornerDownLeft className="h-3.5 w-3.5" />
                        Repay
                      </Button>
                    )}
                    {inv.profitShare?.enabled && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs text-amber-600 border-amber-500/30"
                        onClick={() => handleOpenProfit(inv)}
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        Profit
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 px-2 text-xs"
                      onClick={() => handleOpenEdit(inv)}
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="cancel"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setDeleteTarget(inv)}
                      title="Delete Record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </MobileRecordCard>
            );
          }}
          renderTable={() => (
            <div className="overflow-x-auto min-w-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10 px-2.5">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 h-4 w-4 cursor-pointer"
                        checked={isAllPageSelected}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">ID</TableHead>
                    <TableHead className="px-2 text-[11px] min-w-[130px]">Investor</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Taken</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Returned</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Outstanding</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Profit Share</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Taken Date</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Maturity</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Method</TableHead>
                    <TableHead className="px-2 text-[11px] whitespace-nowrap">Status</TableHead>
                    <TableHead className="w-14 px-2 text-right text-[11px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {investments.map((inv) => {
                    const taken = Number(inv.takenAmount) || 0;
                    const returned = Number(inv.returnedAmount) || 0;
                    const outstanding = Math.max(0, taken - returned);

                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="w-10 px-2.5">
                          <input
                            type="checkbox"
                            className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 h-4 w-4 cursor-pointer"
                            checked={selectedIds.includes(inv.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIds([...selectedIds, inv.id]);
                              } else {
                                setSelectedIds(selectedIds.filter((id) => id !== inv.id));
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell className="px-2 font-mono text-[11px] font-semibold text-foreground whitespace-nowrap">
                          {String(inv.did || inv.id).toUpperCase()}
                        </TableCell>
                        <TableCell className="px-2 min-w-0 max-w-[160px]">
                          <div className="font-semibold text-xs text-foreground truncate">{inv.investorName}</div>
                          {inv.notes && <div className="text-[10px] text-muted-foreground truncate">{inv.notes}</div>}
                        </TableCell>
                        <TableCell className="px-2 text-xs font-bold text-foreground font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(taken)}
                        </TableCell>
                        <TableCell className="px-2 text-xs font-semibold text-emerald-600 font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(returned)}
                        </TableCell>
                        <TableCell className="px-2 text-xs font-bold text-purple-600 font-mono tabular-nums whitespace-nowrap">
                          {formatCurrency(outstanding)}
                        </TableCell>
                        <TableCell className="px-2 text-xs whitespace-nowrap tabular-nums">
                          {inv.profitShare?.enabled ? (
                            <div className="space-y-0.5">
                              <div className="font-semibold text-foreground text-[11px]">{describeProfitShare(inv.profitShare)}</div>
                              <div className="text-[10px] text-muted-foreground">
                                Earned {formatCurrency(inv.profit.accrued)} · Paid {formatCurrency(inv.profit.paid)}
                              </div>
                              <div className="text-[10px] font-semibold text-amber-600">Due {formatCurrency(inv.profit.due)}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 text-[11px] text-muted-foreground whitespace-nowrap tabular-nums">
                          {inv.takenDate || '—'}
                        </TableCell>
                        <TableCell className="px-2 text-[11px] text-muted-foreground whitespace-nowrap tabular-nums">
                          {inv.returnedDate || 'Ongoing'}
                        </TableCell>
                        <TableCell className="px-2 whitespace-nowrap">
                          <Badge variant="outline" className="text-[10px] bg-muted/40">
                            {inv.paymentMethod}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-2 whitespace-nowrap">{getStatusBadge(inv.status)}</TableCell>
                        <TableCell className="px-2 text-right whitespace-nowrap">
                          <DropdownMenu>
                            <DropdownMenuTrigger render={
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Actions</span>
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            } />
                            <DropdownMenuContent align="end" className="text-xs">
                              <DropdownMenuLabel>Investment Actions</DropdownMenuLabel>
                              {outstanding > 0 && (
                                <DropdownMenuItem
                                  className="cursor-pointer gap-2 text-emerald-600 font-semibold"
                                  onClick={() => {
                                    setReturnTarget(inv);
                                    setReturnModalOpen(true);
                                  }}
                                >
                                  <CornerDownLeft className="w-3.5 h-3.5" />
                                  <span>Record Repayment</span>
                                </DropdownMenuItem>
                              )}
                              {inv.profitShare?.enabled && (
                                <DropdownMenuItem
                                  className="cursor-pointer gap-2 text-amber-600 font-semibold"
                                  onClick={() => handleOpenProfit(inv)}
                                >
                                  <DollarSign className="w-3.5 h-3.5" />
                                  <span>Pay Profit</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                className="cursor-pointer gap-2"
                                onClick={() => handleOpenEdit(inv)}
                              >
                                <Edit className="w-3.5 h-3.5 text-primary" />
                                <span>Edit Investment</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive cursor-pointer gap-2"
                                onClick={() => setDeleteTarget(inv)}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Record</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t px-4 py-3 bg-muted/10">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) setCurrentPage((p) => p - 1);
                    }}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <PaginationItem key={i + 1}>
                    <PaginationLink
                      href="#"
                      isActive={currentPage === i + 1}
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage(i + 1);
                      }}
                      className="cursor-pointer"
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage < totalPages) setCurrentPage((p) => p + 1);
                    }}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      {/* Add / Edit Investment Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Landmark className="w-5 h-5 text-primary" />
              {editingInv ? 'Edit Investment Record' : 'Record New Investment Tranche'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select investor and record taken/returned capital details.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-1 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">
                Select Investor <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.investorId}
                onValueChange={handleSelectInvestor}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="Select Investor" />
                </SelectTrigger>
                <SelectContent>
                  {allInvestors.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.type} - {i.phone || i.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">
                  Taken Amount (৳) <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={formData.takenAmount}
                  onChange={(e) => setFormData({ ...formData, takenAmount: e.target.value })}
                  className="text-xs font-semibold font-mono"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">
                  Returned Amount (৳)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={formData.returnedAmount}
                  onChange={(e) => setFormData({ ...formData, returnedAmount: e.target.value })}
                  className="text-xs font-semibold font-mono text-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Taken Date</label>
                <Input
                  type="date"
                  value={formData.takenDate}
                  onChange={(e) => setFormData({ ...formData, takenDate: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Expected Return / Maturity</label>
                <Input
                  type="date"
                  value={formData.returnedDate}
                  onChange={(e) => setFormData({ ...formData, returnedDate: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Payment Method</label>
                <Select
                  value={formData.paymentMethod}
                  onValueChange={(v) => setFormData({ ...formData, paymentMethod: v })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="bKash">bKash</SelectItem>
                    <SelectItem value="Nagad">Nagad</SelectItem>
                    <SelectItem value="Card">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Status</label>
                <Select
                  value={formData.status}
                  onValueChange={(v) => setFormData({ ...formData, status: v })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Partial">Partial Return</SelectItem>
                    <SelectItem value="Returned">Returned (Settled)</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-3 bg-muted/20">
              <label className="flex items-center gap-2 font-semibold text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer"
                  checked={formData.profitEnabled}
                  onChange={(e) => setFormData({ ...formData, profitEnabled: e.target.checked })}
                />
                Profit sharing with this investor
              </label>

              {formData.profitEnabled && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Profit Type</label>
                      <Select
                        value={formData.profitType}
                        onValueChange={(v) => setFormData({ ...formData, profitType: v })}
                      >
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Profit Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage of invested amount</SelectItem>
                          <SelectItem value="fixed">Fixed amount</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">
                        {formData.profitType === 'percentage' ? 'Profit Rate (%)' : 'Profit Amount (৳)'}{' '}
                        <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="number"
                        min="0"
                        max={formData.profitType === 'percentage' ? '100' : undefined}
                        step="any"
                        placeholder="0"
                        value={formData.profitValue}
                        onChange={(e) => setFormData({ ...formData, profitValue: e.target.value })}
                        className="text-xs font-semibold font-mono"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer"
                      checked={formData.profitRecurring}
                      onChange={(e) => setFormData({ ...formData, profitRecurring: e.target.checked })}
                    />
                    <span>Monthly (recurring), otherwise paid once</span>
                  </label>

                  {Number(formData.profitValue) > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      Profit:{' '}
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          formData.profitType === 'percentage'
                            ? ((Number(formData.takenAmount) || 0) * Number(formData.profitValue)) / 100
                            : Number(formData.profitValue)
                        )}
                      </span>{' '}
                      {formData.profitRecurring ? 'every month' : 'one time'}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Notes / Tranche Terms</label>
              <Textarea
                placeholder="Profit share terms, duration, dividend schedule..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="text-xs min-h-[70px]"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="cancel" size="sm" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isAdding || isUpdating}>
                {isAdding || isUpdating ? 'Saving...' : editingInv ? 'Update Investment' : 'Save Investment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay Profit Modal */}
      <Dialog open={!!profitTarget} onOpenChange={(open) => !open && setProfitTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Pay Profit to {profitTarget?.investorName}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {profitTarget?.profit &&
                `Profit ${describeProfitShare(profitTarget.profitShare)} · Earned ${formatCurrency(profitTarget.profit.accrued)} · Paid ${formatCurrency(profitTarget.profit.paid)} · Due ${formatCurrency(profitTarget.profit.due)}`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProfit} className="space-y-4 py-1 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">
                Profit Amount (৳) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                placeholder="0.00"
                value={profitForm.amount}
                onChange={(e) => setProfitForm({ ...profitForm, amount: e.target.value })}
                className="text-xs font-semibold font-mono"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Payment Date</label>
                <Input
                  type="date"
                  value={profitForm.date}
                  onChange={(e) => setProfitForm({ ...profitForm, date: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Payment Method</label>
                <Select
                  value={profitForm.paymentMethod}
                  onValueChange={(v) => setProfitForm({ ...profitForm, paymentMethod: v })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="bKash">bKash</SelectItem>
                    <SelectItem value="Nagad">Nagad</SelectItem>
                    <SelectItem value="Card">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Notes</label>
              <Textarea
                placeholder="e.g. October profit share"
                value={profitForm.notes}
                onChange={(e) => setProfitForm({ ...profitForm, notes: e.target.value })}
                className="text-xs min-h-[60px]"
              />
            </div>

            <p className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-[11px] text-muted-foreground">
              Recorded as a paid bill under <span className="font-bold text-amber-600">Investment Profit</span>, so the account balance stays in sync.
            </p>

            <DialogFooter className="pt-2">
              <Button type="button" variant="cancel" size="sm" onClick={() => setProfitTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isRecordingProfit}>
                {isRecordingProfit ? 'Saving...' : 'Confirm Profit Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Return Investment Modal */}
      <ReturnInvestmentModal
        open={returnModalOpen}
        onOpenChange={(open) => {
          setReturnModalOpen(open);
          if (!open) setReturnTarget(null);
        }}
        defaultInvestorId={returnTarget?.investorId || ''}
        defaultInvestmentId={returnTarget?.id || ''}
        onSuccess={() => {
          setReturnTarget(null);
          if (refetch) refetch();
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title="Delete Investment Record"
        description={`Are you sure you want to delete investment record ${deleteTarget?.id} for "${deleteTarget?.investorName}"?`}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
        isDeleting={isBulkDeleting}
        title="Delete Selected Investment Records"
        description={`Are you sure you want to delete ${selectedIds.length} selected investment record(s)?`}
      />
    </div>
  );
};

export default InvestmentsListPage;
