import { isValidEmail, isValidPhone } from '@/lib/checkout'

export type CustomerField = 'name' | 'phone' | 'email' | 'address' | 'district' | 'thana'

export type CustomerValidationInput = Record<CustomerField, string>

export type CustomerValidationOptions = {
  lang?: 'bn' | 'en'
  skipThana?: boolean
}

const CUSTOMER_FIELDS: CustomerField[] = ['name', 'phone', 'email', 'address', 'district', 'thana']

// Validates a single customer checkout field and returns a localized error message if invalid
export const validateCustomerField = (field: CustomerField, value: string, opts?: CustomerValidationOptions): string | undefined => {
  const isEn = opts?.lang === 'en'
  const trimmed = value.trim()
  switch (field) {
    case 'name':
      return trimmed.length >= 2 ? undefined : isEn ? 'Please enter your full name (at least 2 characters)' : 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)'
    case 'phone':
      return isValidPhone(value) ? undefined : isEn ? 'Please enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX)' : 'অনুগ্রহ করে একটি সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)'
    case 'email':
      return trimmed.length > 0 && isValidEmail(trimmed) ? undefined : isEn ? 'Please enter a valid email address' : 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন'
    case 'address':
      return trimmed.length >= 5 ? undefined : isEn ? 'Please enter your full delivery address (at least 5 characters)' : 'অনুগ্রহ করে বিস্তারিত ডেলিভারি ঠিকানা লিখুন (কমপক্ষে ৫ অক্ষর)'
    case 'district':
      return trimmed ? undefined : isEn ? 'Please select your district' : 'অনুগ্রহ করে আপনার জেলা নির্বাচন করুন'
    case 'thana':
      if (opts?.skipThana) return undefined
      return trimmed.length >= 2 ? undefined : isEn ? 'Please enter your thana / upazila (at least 2 characters)' : 'অনুগ্রহ করে আপনার থানা / উপজেলার নাম লিখুন (কমপক্ষে ২ অক্ষর)'
  }
}

// Validates all customer checkout fields and returns a map of invalid fields to error messages
export const validateCustomerForm = (input: CustomerValidationInput, opts?: CustomerValidationOptions): Partial<Record<CustomerField, string>> => {
  const errors: Partial<Record<CustomerField, string>> = {}
  for (const field of CUSTOMER_FIELDS) {
    const err = validateCustomerField(field, input[field] ?? '', opts)
    if (err) errors[field] = err
  }
  return errors
}
