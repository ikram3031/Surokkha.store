import { useEffect, useState } from 'react'
import { Zap } from 'lucide-react'
import { useSectionBackground } from '@/hooks/useSectionBackground'
import { L } from '@/lib/i18n'

// Shown until a hero image is set in the dashboard (CMS → Section Backgrounds → "Home hero")
const FALLBACK_IMAGE = '/banners/trial-pack-packets.webp'

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// Returns 23:59:59 tonight in Bangladesh time as a timestamp
const tonightEndMs = () => {
  const dhakaNow = Date.now() + DHAKA_OFFSET_MS
  return dhakaNow - (dhakaNow % DAY_MS) + DAY_MS - 1000 - DHAKA_OFFSET_MS
}

// Pads a number to two digits and shows it in Bangla digits when the site is in Bangla
const two = (n: number) => L(String(n).padStart(2, '0'), String(n).padStart(2, '0').replace(/d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]))

// Counts down the seconds left until 11:59 PM tonight, Bangladesh time
const useTonightCountdown = () => {
  const [left, setLeft] = useState(() => Math.max(0, tonightEndMs() - Date.now()))
  useEffect(() => {
    const id = window.setInterval(() => setLeft(Math.max(0, tonightEndMs() - Date.now())), 1000)
    return () => window.clearInterval(id)
  }, [])
  const total = Math.floor(left / 1000)
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 }
}


// Home hero: unified full-container-width banner across mobile and desktop, plus delivery notice
export const HomeHero = () => {
  const cmsImage = useSectionBackground('hero')
  const { h, m, s } = useTonightCountdown()
  const units = [
    { v: h, label: L('Hours', 'ঘণ্টা') },
    { v: m, label: L('Min', 'মিনিট') },
    { v: s, label: L('Sec', 'সেকেন্ড') },
  ]

  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-2 md:pt-6 md:pb-4">
        <div className="relative overflow-hidden rounded-3xl bg-header text-white shadow-lg">
          <img src={cmsImage ?? FALLBACK_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 bg-black/65" aria-hidden="true" />
          <div className="relative flex flex-col items-center p-5 py-7 text-center md:p-10 md:py-12 lg:p-12 lg:py-14">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur md:text-sm">
              <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {L('Limited time offer', 'সীমিত সময়ের অফার')}
            </p>
            <h1 className="mt-3 font-display text-[28px] font-bold leading-tight md:text-4xl lg:text-5xl">
              {L('November Flash Sale', 'নভেম্বর ফ্ল্যাশ সেল')}
            </h1>
            <div className="mt-2 flex items-end justify-center gap-2.5 md:mt-3">
              <span className="font-display text-7xl font-bold leading-none text-amber-300 md:text-8xl">{L('30%', '৩০%')}</span>
              <span className="pb-1.5 text-left text-lg font-semibold leading-tight md:text-2xl">
                {L('up to', 'পর্যন্ত')}
                <br />
                {L('off', 'ছাড়')}
              </span>
            </div>
            <p className="mt-3 text-sm font-semibold md:text-base">
              {L('Min 15% off on all products · ends tonight 11:59 PM', 'সকল প্রোডাক্টে কমপক্ষে ১৫% ছাড় · অফার শেষ আজ রাত ১১:৫৯')}
            </p>
            <div className="mt-3 flex items-center justify-center gap-2" role="timer" aria-label={L('Time left in the offer', 'অফার শেষ হতে বাকি')}>
              {units.map((u, i) => (
                <div key={u.label} className="flex items-center gap-2">
                  {i > 0 && <span className="text-xl font-bold text-amber-300" aria-hidden="true">:</span>}
                  <div className="min-w-[3.25rem] rounded-xl bg-white/15 px-2 py-1.5 text-center backdrop-blur md:min-w-[4rem]">
                    <div className="font-display text-2xl font-bold leading-none tabular-nums text-amber-300 md:text-3xl">{two(u.v)}</div>
                    <div className="mt-1 text-[10px] font-medium uppercase tracking-wide text-white/80 md:text-xs">{u.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
