import type { ReactNode } from 'react'
import { Flower2, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { BoxIcon, BottleIcon, ComboIcon } from '@/components/icons/ArtIcons'
import type { ShopFilter } from '@/components/shop/FilterBar'
import { useCategories } from '@/hooks/useCategories'
import { SectionBackground } from '@/components/SectionBackground'
import { SectionHeading } from '@/components/SectionHeading'
import { L } from '@/lib/i18n'

// Look and blurb per category slug. The tiles themselves come from the API, so a category with no
// entry here still shows up — with the default icon, tint and no blurb.
const DEFAULT_STYLE = { bg: 'bg-secondary hover:bg-muted', icon: <Sparkles className="h-full w-full text-primary" strokeWidth={1.5} />, desc: '' }

const STYLE_BY_SLUG: Record<string, { bg: string; icon: ReactNode; desc: string }> = {
  wellness: {
    bg: 'bg-secondary hover:bg-muted',
    icon: <BoxIcon c1="#F4919F" c2="#C9475F" />,
    desc: L('MO Blue, MO Pink & MO White', 'MO ব্লু, MO পিংক ও MO হোয়াইট'),
  },
  'personal-care': {
    bg: 'bg-accent hover:bg-accent/80',
    icon: <BottleIcon c1="#F5E6D3" c2="#948B86" />,
    desc: L('Daily soothing moisture & body care', 'দৈনন্দিন ময়েশ্চার ও বডি কেয়ার'),
  },
  combo: {
    bg: 'bg-muted hover:bg-muted/70',
    icon: <ComboIcon />,
    desc: L('Better together, for less', 'একসাথে নিন, কম দামে'),
  },
  'feminine-care': {
    bg: 'bg-secondary hover:bg-muted',
    icon: <Flower2 className="h-full w-full text-primary" strokeWidth={1.5} />,
    desc: L('Personal care & hygiene', 'ব্যক্তিগত যত্ন ও স্বাস্থ্যবিধি'),
  },
  perfume: {
    bg: 'bg-accent hover:bg-accent/80',
    icon: <BottleIcon c1="#F5E6D3" c2="#948B86" />,
    desc: L('Long-lasting everyday fragrance', 'সারাদিনের জন্য সুগন্ধ'),
  },
  skincare: {
    bg: 'bg-accent hover:bg-accent/80',
    icon: <BottleIcon c1="#F5E6D3" c2="#948B86" />,
    desc: L('Daily care for healthy skin', 'সুস্থ ত্বকের দৈনন্দিন যত্ন'),
  },
}

export function Categories({ onSelect }: { onSelect: (cat: ShopFilter) => void }) {
  const categories = useCategories()
  if (categories.length === 0) return null

  return (
    <section id="categories" className="relative overflow-hidden">
      <SectionBackground name="categories" />
      <div className="relative mx-auto max-w-7xl px-4 py-14">
      <SectionHeading align="center" title={L('What are you looking for?', 'আপনি কী খুঁজছেন?')} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => {
          const style = STYLE_BY_SLUG[category.slug] ?? DEFAULT_STYLE
          return (
          <Card
            key={category.slug}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(category.slug)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelect(category.slug)
            }}
            className={`flex cursor-pointer flex-row items-center gap-4 rounded-[2rem] border-none p-5 text-left shadow-none ${style.bg}`}
          >
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-background p-3 lg:h-[4.5rem] lg:w-[4.5rem]">
              {style.icon}
            </span>
            <span>
              <span className="block font-display text-xl font-bold">{category.label}</span>
              {style.desc && <span className="text-sm text-muted-foreground">{style.desc}</span>}
            </span>
          </Card>
          )
        })}
      </div>
      </div>
    </section>
  )
}
