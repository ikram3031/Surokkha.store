import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Globe, Store, Layers, CheckCircle2, X } from "lucide-react";

// Site picker dialog for choosing the target storefront or Other mode on New Custom Order
export const CustomOrderSiteModal = ({
  open,
  onOpenChange,
  collections = [],
  selectedSiteKey = null,
  onSelectSite,
  allowDismiss = false,
}) => {
  // Prevent closing the dialog when initial site selection is mandatory
  const handleOpenChange = (nextOpen) => {
    if (!nextOpen && !allowDismiss) return;
    if (onOpenChange) onOpenChange(nextOpen);
  };

  // Notify parent of the chosen site key and close the dialog
  const handleSelect = (siteKey) => {
    if (onSelectSite) onSelectSite(siteKey);
    if (onOpenChange) onOpenChange(false);
  };

  const isOtherSelected = selectedSiteKey === "other";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={allowDismiss}
        className="sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Store className="h-4 w-4 text-primary" />
            Create Custom Order For...
          </DialogTitle>
          <DialogDescription>
            Choose which storefront this custom order belongs to. Selecting a site loads its catalog and enables Meta pixel reporting.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2.5 py-1">
          {collections.map((site) => {
            const isSelected = selectedSiteKey === site.key;
            return (
              <button
                key={site.key}
                type="button"
                onClick={() => handleSelect(site.key)}
                className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-card hover:border-primary/50 hover:bg-accent/40"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Badge
                    variant="outline"
                    className={`mt-0.5 shrink-0 font-mono text-xs font-semibold ${site.badgeClass || ""}`}
                  >
                    {site.prefix || site.key}
                  </Badge>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-foreground">
                        {site.siteName}
                      </span>
                      {isSelected && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          Selected
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {site.domain && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Globe className="h-3 w-3 shrink-0" />
                          {site.domain}
                        </span>
                      )}
                      {(site.collection || site.apiEndpoint) && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground/80">
                          <Layers className="h-3 w-3 shrink-0" />
                          {site.collection || site.apiEndpoint}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {isSelected && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => handleSelect("other")}
            className={`group flex w-full items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 text-left transition-all cursor-pointer ${
              isOtherSelected
                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                : "border-border bg-muted/30 hover:border-primary/50 hover:bg-accent/40"
            }`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <Badge
                variant="outline"
                className="mt-0.5 shrink-0 font-mono text-xs font-semibold bg-muted text-muted-foreground border-border"
              >
                OTHER
              </Badge>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">Other</span>
                  {isOtherSelected && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      Selected
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Items catalog &amp; custom products only — no Meta pixel reporting
                </p>
              </div>
            </div>
            {isOtherSelected && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            )}
          </button>
        </div>

        {allowDismiss && (
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              onClick={() => handleOpenChange(false)}
              className="gap-1.5 cursor-pointer"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CustomOrderSiteModal;
