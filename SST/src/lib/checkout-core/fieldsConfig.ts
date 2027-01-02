export type CustomerField = 'name' | 'phone' | 'email' | 'address' | 'district' | 'thana'

export type CheckoutFieldRule = {
  /** false hides the field everywhere (checkout, landing pages) and skips its validation */
  show: boolean
  /** true blocks the order until the field is filled in correctly */
  required: boolean
}

/**
 * Single source of truth for what every Store checkout and landing-page form asks for.
 * Flip `show` / `required` here and the whole storefront follows — no other file needs editing.
 */
export const CHECKOUT_FIELDS: Record<CustomerField, CheckoutFieldRule> = {
  name: { show: true, required: true },
  phone: { show: true, required: true },
  email: { show: true, required: false },
  address: { show: true, required: true },
  district: { show: true, required: true },
  thana: { show: true, required: false },
}

export const CUSTOMER_FIELDS: CustomerField[] = ['name', 'phone', 'email', 'address', 'district', 'thana']

// Tells whether a checkout field is shown to the customer at all
export const isFieldShown = (field: CustomerField): boolean => CHECKOUT_FIELDS[field]?.show !== false

// Tells whether a checkout field must be filled in before the order can be placed
export const isFieldRequired = (field: CustomerField): boolean => isFieldShown(field) && CHECKOUT_FIELDS[field]?.required === true

// Tells whether a shown field is filled in only when the customer wants to
export const isFieldOptional = (field: CustomerField): boolean => isFieldShown(field) && !isFieldRequired(field)

export const SHOWN_CUSTOMER_FIELDS = (): CustomerField[] => CUSTOMER_FIELDS.filter((f) => isFieldShown(f))
