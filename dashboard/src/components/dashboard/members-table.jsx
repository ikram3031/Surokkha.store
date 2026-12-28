import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useCustomersList } from '@/hooks/use-customers';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  MoreHorizontal,
  Phone,
  ShoppingBag,
} from 'lucide-react';
import { formatDate } from '@/utils/dateHelper';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { apiClient } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { CustomerViewSheet } from '@/components/dashboard/customer-view-sheet';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';

// Renders the customers directory table and mobile cards with batch selection and profile sheet
export const MembersTable = ({
  searchQuery,
  segmentFilter,
  page = 1,
  onTotalPagesChange,
  selectedIds,
  onSelectedIdsChange,
  onTotalChange,
}) => {
  const queryClient = useQueryClient();

  const { data: responseData, isLoading, isError, error, refetch } = useCustomersList({
    search: searchQuery,
    page,
    limit: 15,
  });

  const members = responseData?.data ?? [];
  const totalPages = responseData?.meta?.totalPages ?? 1;

  useEffect(() => {
    if (onTotalPagesChange && responseData?.meta) {
      onTotalPagesChange(totalPages);
    }
    if (onTotalChange && responseData?.meta) {
      onTotalChange(responseData.meta.total);
    }
  }, [totalPages, onTotalPagesChange, onTotalChange, responseData]);

  // Prepares a quick message toast for the selected customer
  const handleSendMessage = (member) => {
    toast.info(`Preparing message for ${member.email}`);
  };

  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Soft-deletes a customer record after confirmation
  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/v1/customers/${deleteTarget.id}`);
      toast.success(`Customer ${deleteTarget.name} deleted.`);
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      onSelectedIdsChange(selectedIds.filter(id => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete customer.');
    } finally {
      setIsDeleting(false);
    }
  };

  const isAllPageSelected = members.length > 0 && members.every(m => selectedIds.includes(m.id));

  // Toggles selection for a single customer row
  const toggleOne = (id, checked) => {
    if (checked) {
      onSelectedIdsChange(Array.from(new Set([...selectedIds, id])));
    } else {
      onSelectedIdsChange(selectedIds.filter((item) => item !== id));
    }
  };

  return (
    <>
      <ResponsiveDataTable
        rows={members}
        isLoading={isLoading}
        isError={isError}
        errorTitle="Error"
        errorDescription={`Failed to fetch customers. ${error instanceof Error ? error.message : 'Unknown error occurred.'}`}
        onRetry={refetch}
        emptyTitle="No customers found"
        emptyDescription="No customer records match your current search."
        renderMobileCard={(member) => {
          const isSelected = selectedIds.includes(member.id);
          return (
            <MobileRecordCard
              key={member.id}
              selected={isSelected}
              onClick={() => setViewTarget(member)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => toggleOne(member.id, Boolean(checked))}
                    aria-label={`Select ${member.name}`}
                  />
                  <Avatar className="h-9 w-9 shrink-0 border">
                    <AvatarImage src={member.avatar} alt={member.name} />
                    <AvatarFallback>{(member.name || 'CU').substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{member.email || '—'}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-foreground">৳{Number(member.lifetimeSpent || 0).toFixed(2)}</p>
                  <p className="inline-flex items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                    <ShoppingBag className="h-3 w-3" /> {member.totalOrders} orders
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                  {member.phone ? (
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<a href={`tel:${member.phone}`} />}
                      className="h-8 gap-1 px-2.5 font-mono text-xs"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {member.phone}
                    </Button>
                  ) : (
                    <span className="text-muted-foreground">No phone</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">{formatDate(member.joinedDate)}</span>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    } />
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => setViewTarget(member)}>View</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleSendMessage(member)}>Send Message</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive cursor-pointer"
                        onClick={() => setDeleteTarget({ id: member.id, name: member.name })}
                      >
                        Delete Customer
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </MobileRecordCard>
          );
        }}
        renderTable={() => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px] px-4">
                  <Checkbox
                    checked={isAllPageSelected}
                    onCheckedChange={(checked) => {
                      const pageIds = members.map(m => m.id);
                      if (checked) {
                        onSelectedIdsChange(Array.from(new Set([...selectedIds, ...pageIds])));
                      } else {
                        onSelectedIdsChange(selectedIds.filter(id => !pageIds.includes(id)));
                      }
                    }}
                    aria-label="Select all customers on page"
                  />
                </TableHead>
                <TableHead className="w-[200px] min-w-[160px]">Customer</TableHead>
                <TableHead className="w-[200px]">Email</TableHead>
                <TableHead className="w-[130px]">Phone</TableHead>
                <TableHead className="w-[100px] text-right">Total Orders</TableHead>
                <TableHead className="w-[130px] text-right">Lifetime Spent</TableHead>
                <TableHead className="w-[110px]">Joined Date</TableHead>
                <TableHead className="w-[60px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow
                  key={member.id}
                  className="cursor-pointer"
                  data-state={selectedIds.includes(member.id) ? 'selected' : undefined}
                  onClick={() => setViewTarget(member)}
                >
                  <TableCell className="w-[50px] px-4" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(member.id)}
                      onCheckedChange={(checked) => toggleOne(member.id, Boolean(checked))}
                      aria-label={`Select ${member.name}`}
                    />
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <div className="flex items-center gap-3 min-w-0 group">
                      <Avatar className="h-9 w-9 flex-shrink-0 border group-hover:border-primary transition-colors">
                        <AvatarImage src={member.avatar} alt={member.name} />
                        <AvatarFallback>{(member.name || 'CU').substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-foreground truncate group-hover:text-primary transition-colors" title={member.name}>
                        {member.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <span className="truncate block text-muted-foreground" title={member.email}>{member.email}</span>
                  </TableCell>
                  <TableCell className="w-[130px] font-mono text-muted-foreground whitespace-nowrap">{member.phone}</TableCell>
                  <TableCell className="text-right w-[100px] font-semibold tabular-nums">{member.totalOrders}</TableCell>
                  <TableCell className="text-right w-[130px] font-bold tabular-nums whitespace-nowrap text-foreground">৳{Number(member.lifetimeSpent || 0).toFixed(2)}</TableCell>
                  <TableCell className="w-[110px] whitespace-nowrap">{formatDate(member.joinedDate)}</TableCell>
                  <TableCell className="text-right w-[60px]" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setViewTarget(member)}>
                          View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleSendMessage(member)}>
                          Send Message
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive cursor-pointer"
                          onClick={() => setDeleteTarget({ id: member.id, name: member.name })}
                        >
                          Delete Customer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDeleteMember}
        isDeleting={isDeleting}
        title="Delete Customer"
        description={`Are you sure you want to delete customer ${deleteTarget?.name ?? ''}?`}
      />

      <CustomerViewSheet customer={viewTarget} onClose={() => setViewTarget(null)} />
    </>
  );
};
