import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-(--ui-input-border) bg-(--ui-input-textarea-bg) px-2.5 py-2 text-base text-(--ui-input-text) transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-(--ui-input-focus) focus-visible:ring-3 focus-visible:ring-(--ui-input-ring) disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive! aria-invalid:ring-3 aria-invalid:ring-destructive/20! md:text-sm dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50! dark:aria-invalid:ring-destructive/40!",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
