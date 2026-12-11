import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Globe, Loader2, Plus, Store } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { SITE_CONFIGS_API } from './whiteLabelUtils';

// Modal for creating a brand-new White Label or converting an existing Store
const WhiteLabelCreateModal = ({ open, initialMode = 'White Label', onOpenChange, onCreated }) => {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('active');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setName('');
      setDomain('');
      setEmail('');
      setStatus('active');
    }
  }, [open, initialMode]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        domain: domain.trim().toLowerCase(),
        sourceType: mode,
        status,
        contact: {
          email: email.trim(),
        },
      };
      const res = await apiClient.post(SITE_CONFIGS_API, payload);
      return res.data?.data || res.data;
    },
    onSuccess: (created) => {
      toast.success(
        mode === 'Converted Store'
          ? 'Store converted to White Label successfully'
          : 'White Label created successfully'
      );
      onOpenChange(false);
      if (onCreated) onCreated(created);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to create White Label');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('White Label Name is required');
      return;
    }
    if (!domain.trim()) {
      toast.error('Custom Domain is required');
      return;
    }
    createMutation.mutate();
  };

  const isConvert = mode === 'Converted Store';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            {isConvert ? <Store className="h-4 w-4 text-primary" /> : <Globe className="h-4 w-4 text-primary" />}
            <span>{isConvert ? 'Convert Store to White Label' : 'Create White Label'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Provision a dedicated storefront domain served dynamically via the site-config API.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-muted/60 border border-border/60">
            <button
              type="button"
              onClick={() => setMode('White Label')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !isConvert
                  ? 'bg-background text-foreground shadow-xs border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span>Create White Label</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('Converted Store')}
              className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isConvert
                  ? 'bg-background text-foreground shadow-xs border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Store className="h-3.5 w-3.5 shrink-0" />
              <span>Convert Store</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">White Label Name</Label>
            <Input
              placeholder="e.g. Surokkha Store"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={createMutation.isPending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Custom Domain</Label>
            <Input
              placeholder="e.g. surokkhastore.shop"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              disabled={createMutation.isPending}
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Enter bare hostname without protocol (normalized automatically).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Support Email</Label>
              <Input
                type="email"
                placeholder="support@yourdomain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={createMutation.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Initial Status</Label>
              <Select value={status} onValueChange={setStatus} disabled={createMutation.isPending}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
              className="whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="whitespace-nowrap shrink-0 cursor-pointer gap-1.5"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <Plus className="h-4 w-4 shrink-0" />
              )}
              <span>{isConvert ? 'Convert Store' : 'Create White Label'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default WhiteLabelCreateModal;
