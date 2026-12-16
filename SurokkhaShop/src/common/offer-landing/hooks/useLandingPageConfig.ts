import { useEffect, useState } from 'react'
import { api } from '@offer/lib/api/client'
import { DISCOUNT_TIERS, type DiscountTier } from '@offer/data/offerProducts'

interface LandingPageApiResponse {
  data?: {
    slug?: string
    isActive?: boolean
    hasTieredDiscount?: boolean
    discountTiers?: { minAmount?: number; discountPercent?: number }[]
    badgeText?: string
    heroTitle?: string
    heroSubtitle?: string
  }
}

// Fetches dynamic discount tiers and optional text overrides for a landing page slug
export const useLandingPageConfig = (slug = 'offer') => {
  const [tiers, setTiers] = useState<DiscountTier[]>(DISCOUNT_TIERS)
  const [heroTitle, setHeroTitle] = useState('')
  const [heroSubtitle, setHeroSubtitle] = useState('')
  const [badgeText, setBadgeText] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api
      .get<LandingPageApiResponse>(`/landing-pages/${encodeURIComponent(slug)}`, undefined, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return
        const cfg = res?.data
        if (!cfg) return
        if (cfg.hasTieredDiscount && Array.isArray(cfg.discountTiers) && cfg.discountTiers.length > 0) {
          const parsed = cfg.discountTiers
            .map((t) => ({ min: Number(t.minAmount) || 0, off: Number(t.discountPercent) || 0 }))
            .filter((t) => t.min > 0 && t.off > 0)
            .sort((a, b) => a.min - b.min)
          if (parsed.length > 0) setTiers(parsed)
        }
        if (cfg.heroTitle) setHeroTitle(cfg.heroTitle)
        if (cfg.heroSubtitle) setHeroSubtitle(cfg.heroSubtitle)
        if (cfg.badgeText) setBadgeText(cfg.badgeText)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [slug])

  return { tiers, heroTitle, heroSubtitle, badgeText }
}
