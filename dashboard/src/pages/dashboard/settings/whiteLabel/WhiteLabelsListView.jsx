import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  Search,
  Settings2,
  Store,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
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
} from '@/components/ui/table';
import { resolveImageUrl } from '@/lib/api-client';
import { getBrandInitials } from './whiteLabelUtils';

// Renders View A: searchable, filterable table of all White Label storefront instances
const WhiteLabelsListView = ({
  configs,
  isLoading,
  selectedId,
  togglingId,
  onSelect,
  onManage,
  onToggleStatus,
  onOpenCreate,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return configs.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.domain || '').toLowerCase().includes(q) ||
        String(item.slug || '').toLowerCase().includes(q) ||
        String(item.contact?.email || '').toLowerCase().includes(q)
      );
    });
  }, [configs, search, statusFilter]);

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader className="pb-4 border-b border-border/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg font-bold text-foreground">White Labels</h2>
            <p className="text-xs text-muted-foreground">
              Manage multi-domain storefronts served dynamically via{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-[11px] text-primary">
                GET /api/v1/site-config?domain=
              </code>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenCreate('Converted Store')}
              className="h-9 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Store className="h-3.5 w-3.5 shrink-0" />
              <span>Convert Store</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenCreate('White Label')}
              className="h-9 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Create White Label</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search by name, domain, slug, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40 h-9 text-xs">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <div className="mx-auto h-11 w-11 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Globe className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {configs.length === 0 ? 'No White Labels configured yet' : 'No matching White Labels'}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {configs.length === 0
                  ? 'Create your first White Label storefront or convert an existing Store to manage its domain, theme, branding, and modules here.'
                  : 'Try adjusting your search query or status filter.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs font-semibold">White Label Instance</TableHead>
                  <TableHead className="text-xs font-semibold">Domain &amp; Slug</TableHead>
                  <TableHead className="text-xs font-semibold">Source Type</TableHead>
                  <TableHead className="text-xs font-semibold">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const isActive = item.status !== 'inactive';
                  const isSelected = item._id === selectedId;
                  const isToggling = togglingId === item._id;
                  const logoUrl = item.branding?.primaryLogo ? resolveImageUrl(item.branding.primaryLogo) : '';

                  return (
                    <TableRow
                      key={item._id}
                      onClick={() => onSelect(item._id)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-primary/5' : ''}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-lg border border-border/60 bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
                            {logoUrl ? (
                              <img src={logoUrl} alt={item.name} className="h-full w-full object-contain p-1" />
                            ) : (
                              <span className="text-xs font-bold text-primary">{getBrandInitials(item.name)}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-foreground truncate">{item.name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {item.contact?.email || 'No support email'}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-0.5">
                          <a
                            href={`https://${item.domain}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:text-primary"
                          >
                            <span>{item.domain}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                          </a>
                          <p className="text-[11px] font-mono text-muted-foreground">{item.slug}</p>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={item.sourceType === 'Converted Store' ? 'secondary' : 'outline'}
                            className="text-[11px] font-medium whitespace-nowrap shrink-0"
                          >
                            {item.sourceType || 'White Label'}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                              item.catalogCollection === 'products'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                                : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30'
                            }`}
                          >
                            {item.catalogCollection === 'products' ? 'Products' : 'Items'}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStatus(item);
                          }}
                          title="Click to toggle Active / Inactive"
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                              : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
                          }`}
                        >
                          {isToggling ? (
                            <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                          ) : isActive ? (
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                          ) : (
                            <XCircle className="h-3 w-3 shrink-0" />
                          )}
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </button>
                      </TableCell>

                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onManage(item._id);
                          }}
                          className="h-8 gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Settings2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Settings</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WhiteLabelsListView;
