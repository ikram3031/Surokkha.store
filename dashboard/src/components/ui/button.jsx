import { isValidElement } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { useMotionSettings } from "@/components/motion"
import styles from "@/styles/styles.json"

// Button styling lives in styles/styles.json so every <Button> shares one definition
const buttonVariants = cva(styles.button.base, {
  variants: {
    variant: styles.button.variants,
    size: styles.button.sizes,
  },
  defaultVariants: styles.button.defaults,
})

// Renders a styled button primitive with variant and size tokens from styles.json
const Button = ({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  disabled = false,
  render,
  children,
  ...props
}) => {
  const { isEnabled } = useMotionSettings()
  const microAnimate = isEnabled("microInteractions")
  const normalizedVariant = variant || "default";
  const finalRender = render || (asChild && isValidElement(children) ? children : undefined);
  const finalChildren = asChild && isValidElement(children) ? undefined : children;

  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={normalizedVariant}
      disabled={disabled || loading}
      className={cn(
        buttonVariants({ variant: normalizedVariant, size }),
        microAnimate ? "active:not-aria-[haspopup]:scale-[0.98]" : "transition-none",
        "in-data-[motion=off]:transition-none in-data-[motion=off]:active:scale-100",
        className
      )}
      render={finalRender}
      {...props}
    >
      {loading && !finalRender && <Loader2 className="animate-spin" />}
      {finalChildren}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
