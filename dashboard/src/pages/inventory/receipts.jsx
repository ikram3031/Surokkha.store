import { Fragment, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';

import { useStockReceipts } from '@/hooks/use-stock-items';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';

const money = (v) => `৳${Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '-');

// Line breakdown shown when a purchase row is opened
const ReceiptLines = ({ receipt }) => (
  <>
    <table className="w-full text-sm">
      <thead className="text-muted-foreground">
        <tr>
          <th className="py-1 text-left font-normal">Item</th>
          <th className="text-right font-normal">Packs</th>
          <th className="text-right font-normal">Units</th>
          <th className="text-right font-normal">Unit cost</th>
          <th className="text-right font-normal">Total</th>
        </tr>
      </thead>
      <tbody>
        {receipt.lines.map((l, i) => (
          <tr key={i}>
            <td className="py-1 font-medium">{l.shortName}</td>
            <td className="text-right">{l.unitsPerPack > 1 ? `${l.packs} × ${l.packLabel || 'pack'} (${l.unitsPerPack})` : '-'}</td>
            <td className="text-right">{l.units}</td>
            <td className="text-right">{money(l.unitCost)}</td>
            <td className="text-right">{money(l.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    {receipt.notes && <p className="mt-2 text-xs text-muted-foreground">{receipt.notes}</p>}
    <p className="mt-1 text-xs text-muted-foreground">Sync version {receipt.version} · ref {receipt.externalRef}</p>
  </>
);

// Received purchases (from Purchases here or from Plexivia), as applied to stock (read-only)
const StockReceiptsPage = () => {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const query = useMemo(() => ({ page, limit: 25, q: q.trim() || undefined }), [page, q]);
  const { data, isLoading, isError, refetch } = useStockReceipts(query);
  const rows = data?.data || [];
  const pg = data?.pagination;

  return (
    <div className="space-y-4">
      <PageHeader
        back={false}
        title="Received Purchases"
        description="Every received purchase as applied to stock, whether recorded here under Purchases or in Plexivia. Edits and cancellations of a purchase update this list and the stock."
      />
      <Card className="min-w-0">
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Purchases</CardTitle>
            <CardDescription>{pg?.total ?? 0} total</CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="w-full pl-8" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Purchase no, vendor or item" />
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 min-w-0">
          <ResponsiveDataTable
            rows={rows}
            isLoading={isLoading}
            isError={isError}
            errorTitle="Could not load purchases."
            onRetry={refetch}
            emptyTitle="No purchases received yet"
            emptyDescription="No purchases received yet. Record one under Purchases."
            emptyFiltered={Boolean(q.trim())}
            onResetFilters={() => {
              setQ('');
              setPage(1);
            }}
            renderMobileCard={(r) => {
              const isOpen = open === r.id;
              return (
                <MobileRecordCard key={r.id} onClick={() => setOpen(isOpen ? null : r.id)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5 shrink-0 text-muted-foreground">
                        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-foreground truncate">{r.purchaseNumber || r.externalRef}</div>
                        <p className="text-xs text-muted-foreground truncate">
                          {r.vendorName || '-'} · {fmtDate(r.receivedAt)} · {r.source === 'surokkha' ? 'Purchases' : 'Plexivia'}
                        </p>
                      </div>
                    </div>
                    {r.status === 'cancelled' ? (
                      <Badge variant="outline" className="border-red-500 text-red-600 shrink-0">Cancelled</Badge>
                    ) : (
                      <Badge variant="outline" className="border-emerald-500 text-emerald-600 shrink-0">In stock</Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs tabular-nums">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Units</span>
                      <span className="font-semibold text-foreground">{r.totalUnits}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">Cost</span>
                      <span className="font-bold text-foreground">{money(r.totalCost)}</span>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="overflow-x-auto rounded-lg border bg-muted/20 p-2.5" onClick={(e) => e.stopPropagation()}>
                      <ReceiptLines receipt={r} />
                    </div>
                  )}
                </MobileRecordCard>
              );
            }}
            renderTable={() => (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8" />
                      <TableHead>Purchase</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Received</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <Fragment key={r.id}>
                        <TableRow className="cursor-pointer" onClick={() => setOpen(open === r.id ? null : r.id)}>
                          <TableCell>{open === r.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</TableCell>
                          <TableCell>
                            <div className="font-medium">{r.purchaseNumber || r.externalRef}</div>
                            <div className="text-xs text-muted-foreground">{r.source === 'surokkha' ? 'Purchases' : 'Plexivia'}</div>
                          </TableCell>
                          <TableCell>{r.vendorName || '-'}</TableCell>
                          <TableCell className="whitespace-nowrap">{fmtDate(r.receivedAt)}</TableCell>
                          <TableCell className="text-right tabular-nums">{r.totalUnits}</TableCell>
                          <TableCell className="text-right tabular-nums">{money(r.totalCost)}</TableCell>
                          <TableCell>
                            {r.status === 'cancelled' ? (
                              <Badge variant="outline" className="border-red-500 text-red-600">Cancelled</Badge>
                            ) : (
                              <Badge variant="outline" className="border-emerald-500 text-emerald-600">In stock</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                        {open === r.id && (
                          <TableRow className="bg-muted/30 hover:bg-muted/30">
                            <TableCell />
                            <TableCell colSpan={6}><ReceiptLines receipt={r} /></TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          />
          {pg && pg.pages > 1 && (
            <div className="flex items-center justify-end gap-2 px-4 py-4">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span className="text-sm text-muted-foreground tabular-nums">Page {page} of {pg.pages}</span>
              <Button variant="outline" size="sm" disabled={page >= pg.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StockReceiptsPage;
