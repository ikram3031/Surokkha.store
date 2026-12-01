import { navigate } from '@/lib/router'
import { usePromoData } from '@/lib/promoOffers'

// Dynamic top scrolling header promo bar driven by Dashboard -> Promotions -> Promo
export const AnnouncementBar = () => {
  const { headerPromos } = usePromoData()

  if (headerPromos.length === 0) return null

  const repeat = headerPromos.length === 1 ? 6 : 4
  const openLink = (link?: string) => {
    if (!link) return
    if (/^https?:\/\//.test(link)) window.location.href = link
    else navigate(link)
  }

  return (
    <div className="group overflow-hidden border-b border-header-bar-foreground/10 bg-header-bar font-medium text-header-bar-foreground [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <div className="animate-marquee flex w-max py-2 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {[0, 1].map((i) => (
          <p key={i} aria-hidden={i === 1} className="flex shrink-0 items-center text-[13px] tracking-wide whitespace-nowrap">
            {Array.from({ length: repeat }).flatMap((_, r) =>
              headerPromos.map((m, j) => (
                <span
                  key={`${r}-${j}`}
                  aria-hidden={r > 0 || undefined}
                  onClick={m.link ? () => openLink(m.link) : undefined}
                  className={`mr-12 flex items-center gap-1.5 ${m.link ? 'cursor-pointer hover:underline' : ''}`}
                >
                  {m.text}
                </span>
              )),
            )}
          </p>
        ))}
      </div>
    </div>
  )
}
