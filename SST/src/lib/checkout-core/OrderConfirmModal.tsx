import { useEffect, useState, type CSSProperties } from 'react'

export interface OrderConfirmModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  submitting: boolean
  customer: { name: string; phone: string; email: string }
  total: number
  lang?: 'bn' | 'en'
}

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  backgroundColor: 'rgba(0, 0, 0, 0.78)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  fontFamily: "'Noto Sans Bengali', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
}

const cardStyle: CSSProperties = {
  position: 'relative',
  width: '100%',
  maxWidth: 440,
  backgroundColor: '#141418',
  color: '#f5f5f7',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: 16,
  padding: 24,
  boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
}

const closeButtonStyle: CSSProperties = {
  position: 'absolute',
  top: 14,
  right: 14,
  width: 32,
  height: 32,
  borderRadius: '50%',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  backgroundColor: 'rgba(255, 255, 255, 0.06)',
  color: '#d1d5db',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: 0,
}

const titleStyle: CSSProperties = {
  margin: '0 36px 10px 0',
  fontSize: 20,
  fontWeight: 700,
  lineHeight: 1.35,
  color: '#ffffff',
}

const noticeStyle: CSSProperties = {
  margin: '0 0 16px',
  fontSize: 14,
  lineHeight: 1.6,
  color: '#d1d5db',
}

const summaryBoxStyle: CSSProperties = {
  backgroundColor: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: 12,
  padding: '12px 14px',
  marginBottom: 20,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  fontSize: 14,
}

const rowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 12,
}

const labelStyle: CSSProperties = {
  color: '#9ca3af',
  flexShrink: 0,
}

const valueStyle: CSSProperties = {
  color: '#f9fafb',
  fontWeight: 600,
  textAlign: 'right',
  wordBreak: 'break-word',
}

const totalRowStyle: CSSProperties = {
  ...rowStyle,
  paddingTop: 8,
  marginTop: 2,
  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
  fontSize: 15,
}

const totalValueStyle: CSSProperties = {
  color: '#fbbf24',
  fontWeight: 700,
  fontVariantNumeric: 'lining-nums tabular-nums',
}

const actionsStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
}

const spinnerStyle: CSSProperties = {
  width: 16,
  height: 16,
  border: '2px solid rgba(255, 255, 255, 0.35)',
  borderTopColor: '#ffffff',
  borderRadius: '50%',
  display: 'inline-block',
  animation: 'sk-order-confirm-spin 0.75s linear infinite',
}

// Displays a self-contained order confirmation modal with a 1-second safety delay
export const OrderConfirmModal = ({ open, onClose, onConfirm, submitting, customer, total, lang = 'bn' }: OrderConfirmModalProps) => {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!open) {
      setReady(false)
      return
    }
    setReady(false)
    const timer = window.setTimeout(() => setReady(true), 1000)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!open) return null

  const isEn = lang === 'en'
  const isBusy = !ready || submitting

  const primaryButtonStyle: CSSProperties = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: 10,
    border: 'none',
    backgroundColor: isBusy ? '#4b5563' : '#be123c',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 700,
    cursor: isBusy ? 'not-allowed' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    opacity: isBusy ? 0.85 : 1,
    transition: 'background-color 0.15s ease',
  }

  const secondaryButtonStyle: CSSProperties = {
    width: '100%',
    padding: '11px 16px',
    borderRadius: 10,
    border: '1px solid rgba(255, 255, 255, 0.2)',
    backgroundColor: 'transparent',
    color: '#e5e7eb',
    fontSize: 14,
    fontWeight: 600,
    cursor: submitting ? 'not-allowed' : 'pointer',
    opacity: submitting ? 0.6 : 1,
  }

  const primaryText = !ready
    ? (isEn ? 'Please wait...' : 'অপেক্ষা করুন...')
    : submitting
      ? (isEn ? 'Placing order...' : 'অর্ডার হচ্ছে...')
      : (isEn ? 'Yes, Confirm Order' : 'হ্যাঁ, অর্ডার কনফার্ম করুন')

  return (
    <div style={overlayStyle} role="dialog" aria-modal="true" aria-labelledby="sk-order-confirm-title" onClick={(e) => { if (!submitting && e.target === e.currentTarget) onClose() }}>
      <style>{'@keyframes sk-order-confirm-spin { to { transform: rotate(360deg); } }'}</style>
      <div style={cardStyle}>
        <button
          type="button"
          style={{ ...closeButtonStyle, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.5 : 1 }}
          disabled={submitting}
          onClick={onClose}
          aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
        <h2 id="sk-order-confirm-title" style={titleStyle}>
          {isEn ? 'Confirm Your Order' : 'অর্ডারটি নিশ্চিত করুন'}
        </h2>
        <p style={noticeStyle}>
          {isEn
            ? 'Your order may be verified via phone call or email confirmation. Please review the details below and confirm your order.'
            : 'আপনার অর্ডারটি ফোন কল বা ইমেইল ভেরিফিকেশনের মাধ্যমে যাচাই করে কনফার্ম করা হতে পারে। অনুগ্রহ করে নিচের তথ্যগুলো সঠিক আছে কিনা দেখে কনফার্ম করুন।'}
        </p>
        <div style={summaryBoxStyle}>
          <div style={rowStyle}>
            <span style={labelStyle}>{isEn ? 'Name' : 'নাম'}</span>
            <span style={valueStyle}>{customer.name}</span>
          </div>
          <div style={rowStyle}>
            <span style={labelStyle}>{isEn ? 'Phone' : 'মোবাইল'}</span>
            <span style={valueStyle}>{customer.phone}</span>
          </div>
          <div style={rowStyle}>
            <span style={labelStyle}>{isEn ? 'Email' : 'ইমেইল'}</span>
            <span style={valueStyle}>{customer.email}</span>
          </div>
          <div style={totalRowStyle}>
            <span style={labelStyle}>{isEn ? 'Total' : 'মোট মূল্য'}</span>
            <span style={totalValueStyle}>{`৳${total.toLocaleString('en-US')}`}</span>
          </div>
        </div>
        <div style={actionsStyle}>
          <button type="button" style={primaryButtonStyle} disabled={isBusy} onClick={onConfirm}>
            {isBusy && <span style={spinnerStyle} aria-hidden="true" />}
            <span>{primaryText}</span>
          </button>
          <button type="button" style={secondaryButtonStyle} disabled={submitting} onClick={onClose}>
            {isEn ? 'Edit Details' : 'তথ্য পরিবর্তন করুন'}
          </button>
        </div>
      </div>
    </div>
  )
}
