import { isValidEmail, isValidPhone } from '@flashSale/lib/checkout'
import { CUSTOMER_FIELDS, isFieldRequired, isFieldShown, type CustomerField } from './fieldsConfig'

export type { CustomerField }

export type CustomerValidationInput = Partial<Record<CustomerField, string>>

export type CustomerValidationOptions = {
  lang?: 'bn' | 'en'
  /** Kept for the landing pages: a district whose thana list came back empty never blocks the order */
  skipThana?: boolean
}

const EMPTY_MESSAGE: Record<CustomerField, [en: string, bn: string]> = {
  name: ['Please enter your name', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦ªà¦¨à¦¾à¦° à¦¨à¦¾à¦® à¦²à¦¿à¦–à§à¦¨'],
  phone: ['Please enter a valid 11-digit mobile number', 'à¦†à¦ªà¦¨à¦¾à¦° à§§à§§ à¦¡à¦¿à¦œà¦¿à¦Ÿà§‡à¦° à¦­à§à¦¯à¦¾à¦²à¦¿à¦¡ à¦¨à¦¾à¦®à§à¦¬à¦¾à¦°à¦Ÿà¦¿ à¦‡à¦¨à¦ªà§à¦Ÿ à¦•à¦°à§à¦¨'],
  email: ['Please enter a valid email address', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦à¦•à¦Ÿà¦¿ à¦¸à¦ à¦¿à¦• à¦‡à¦®à§‡à¦‡à¦² à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦²à¦¿à¦–à§à¦¨'],
  address: ['Please enter your delivery address (at least 5 characters)', 'à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦²à¦¿à¦–à§à¦¨ (à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§« à¦…à¦•à§à¦·à¦°)'],
  district: ['Please select your district', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦ªà¦¨à¦¾à¦° à¦œà§‡à¦²à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨'],
  thana: ['Please enter your thana / upazila (at least 2 characters)', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦ªà¦¨à¦¾à¦° à¦¥à¦¾à¦¨à¦¾ / à¦‰à¦ªà¦œà§‡à¦²à¦¾à¦° à¦¨à¦¾à¦® à¦²à¦¿à¦–à§à¦¨ (à¦•à¦®à¦ªà¦•à§à¦·à§‡ à§¨ à¦…à¦•à§à¦·à¦°)'],
}

const MIN_LENGTH: Partial<Record<CustomerField, number>> = { name: 2, address: 5, thana: 2 }

// Picks the localized message of a field
const messageFor = (field: CustomerField, isEn: boolean): string => (isEn ? EMPTY_MESSAGE[field][0] : EMPTY_MESSAGE[field][1])

// Checks the value's shape once the customer has typed something, whether the field is required or not
const formatError = (field: CustomerField, trimmed: string, isEn: boolean): string | undefined => {
  if (field === 'phone') return isValidPhone(trimmed) ? undefined : messageFor(field, isEn)
  if (field === 'email') return isValidEmail(trimmed) ? undefined : messageFor(field, isEn)
  const min = MIN_LENGTH[field]
  if (min && trimmed.length < min) return messageFor(field, isEn)
  return undefined
}

/** Validates one customer field against CHECKOUT_FIELDS and returns a localized error message if invalid. */
export const validateCustomerField = (field: CustomerField, value: string, opts?: CustomerValidationOptions): string | undefined => {
  if (!isFieldShown(field)) return undefined
  if (field === 'thana' && opts?.skipThana) return undefined
  const isEn = opts?.lang === 'en'
  const trimmed = (value ?? '').trim()
  if (!trimmed) return isFieldRequired(field) ? messageFor(field, isEn) : undefined
  return formatError(field, trimmed, isEn)
}

/** Validates every shown customer field and returns a map of invalid fields to error messages. */
export const validateCustomerForm = (input: CustomerValidationInput, opts?: CustomerValidationOptions): Partial<Record<CustomerField, string>> => {
  const errors: Partial<Record<CustomerField, string>> = {}
  for (const field of CUSTOMER_FIELDS) {
    const err = validateCustomerField(field, input[field] ?? '', opts)
    if (err) errors[field] = err
  }
  return errors
}
