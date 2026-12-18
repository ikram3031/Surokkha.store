import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { ExtraStockRows, StockItemPicker, StockQtyInput } from "@/components/dashboard/inventory/StockItemPicker";

// Card for toggling and connecting a simple or variable product to central inventory stock items
export const LinkToInventoryCard = ({
  productType = "simple",
  stockItem = null,
  setStockItem,
  stockQty = 1,
  setStockQty,
  extraStock = [],
  setExtraStock,
  onPickStockItem,
  variants = [],
  updateVariant,
}) => {
  const hasLinkedStock =
    productType === "variant"
      ? variants.some((v) => Boolean(v.stockItem) || (v.extraStock || []).length > 0)
      : Boolean(stockItem) || extraStock.length > 0;

  const [enabled, setEnabled] = useState(hasLinkedStock);

  useEffect(() => {
    if (hasLinkedStock) setEnabled(true);
  }, [hasLinkedStock]);

  // Toggles inventory linking on or off and clears linked stock items when turned off
  const handleToggle = (checked) => {
    setEnabled(checked);
    if (checked) return;
    if (productType === "variant") {
      variants.forEach((_, idx) => {
        updateVariant?.(idx, "stockItem", null);
        updateVariant?.(idx, "extraStock", []);
      });
      return;
    }
    setStockItem?.(null);
    setExtraStock?.([]);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-4 border-b pb-3">
        <div className="flex items-center gap-2.5">
          <Package className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-sm font-bold text-foreground">Link to Inventory</h3>
            <p className="text-xs text-muted-foreground">
              Connect this product to central stock items so orders deduct inventory automatically.
            </p>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={handleToggle} />
      </div>

      {!enabled ? (
        <p className="text-xs text-muted-foreground">
          Inventory linking is off. Turn it on to connect with inventory products.
        </p>
      ) : productType === "variant" ? (
        variants.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add variations in Product Data above to link each variation to an inventory item.
          </p>
        ) : (
          <div className="space-y-4">
            {variants.map((v, i) => (
              <div key={i} className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-foreground">
                  {v.size?.trim() ? v.size : `Variation #${i + 1}`}
                </div>
                <div className="space-y-1.5">
                  <StockItemPicker
                    className="h-9 w-full bg-background sm:w-96"
                    value={v.stockItem || null}
                    onChange={(id) => updateVariant?.(i, "stockItem", id)}
                    noneLabel="Select inventory item"
                  />
                  <StockQtyInput
                    stockItemId={v.stockItem || null}
                    value={v.stockQty || 1}
                    onChange={(n) => updateVariant?.(i, "stockQty", n)}
                  />
                  {(v.stockItem || (v.extraStock || []).length > 0) && (
                    <div className="pt-1">
                      <ExtraStockRows
                        value={v.extraStock || []}
                        onChange={(list) => updateVariant?.(i, "extraStock", list)}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-2">
          <StockItemPicker
            className="h-9 w-full bg-background sm:w-96"
            value={stockItem || null}
            noneLabel="Select inventory item"
            onChange={(id, piece) => {
              setStockItem?.(id);
              if (piece) onPickStockItem?.(piece);
            }}
          />
          <StockQtyInput
            stockItemId={stockItem}
            value={stockQty}
            onChange={(n) => setStockQty?.(n)}
          />
          {(stockItem || extraStock.length > 0) && (
            <div className="pt-1">
              <ExtraStockRows value={extraStock} onChange={(list) => setExtraStock?.(list)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
