import { isValidElement } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"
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
  render,
  children,
  ...props
}) => {
  const normalizedVariant = variant || "default";
  const finalRender = render || (asChild && isValidElement(children) ? children : undefined);
  const finalChildren = asChild && isValidElement(children) ? undefined : children;

  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={normalizedVariant}
      className={cn(buttonVariants({ variant: normalizedVariant, size, className }))}
      render={finalRender}
      {...props}
    >
      {finalChildren}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
