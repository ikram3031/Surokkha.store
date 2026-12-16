import React from 'react'
import ReactDOM from 'react-dom/client'

const currentPath = typeof window !== 'undefined' ? window.location.pathname.replace(/\/$/, '') : ''

// Global guard preventing resource error events from bubbling
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (event && event.target && event.target instanceof Element) {
      if (typeof event.stopImmediatePropagation === 'function') {
        event.stopImmediatePropagation();
      }
    }
  }, true);
}

const LANDING_ONLY_MODE = false

// Boots the shop application with the main store active and the flash-sale landing page on /flash-sale and /offer
const boot = async () => {
  if (LANDING_ONLY_MODE && typeof window !== 'undefined' && currentPath !== '' && currentPath !== '/offer') {
    window.history.replaceState(null, '', `/${window.location.search}${window.location.hash}`)
  }
  const Root = LANDING_ONLY_MODE
    ? (await Promise.all([import('../common/offer-landing/OfferLandingPage.tsx'), import('../common/index.css')]))[0].default
    : currentPath === '/special-offer'
      ? (await import('../common/views/SpecialOfferView.jsx')).default
      : currentPath === '/combo-offer'
        ? (await import('../common/views/combo-offer/ComboOfferView.jsx')).default
        : currentPath === '/flash-sale'
          ? (await Promise.all([import('../common/flash-sale-landing/OfferLandingPage.tsx'), import('../common/index.css')]))[0].default
          : currentPath === '/offer'
            ? (await Promise.all([import('../common/offer-landing/OfferLandingPage.tsx'), import('../common/index.css')]))[0].default
            : (await Promise.all([import('../common/App.jsx'), import('../common/index.css')]))[0].default
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  )
}

boot()
