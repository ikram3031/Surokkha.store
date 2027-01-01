import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

// Renders a touch-safe text input field with consistent dashboard sizing
const Input = ({ className, type, ...props }) => {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-(--ui-input-border) bg-(--ui-input-bg) px-2.5 py-1 text-base text-(--ui-input-text) transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-(--ui-input-focus) focus-visible:ring-3 focus-visible:ring-(--ui-input-ring) disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive! aria-invalid:ring-3 aria-invalid:ring-destructive/20! md:text-sm dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50! dark:aria-invalid:ring-destructive/40!",
        className
      )}
      {...props}
    />
  )
}

export { Input }
