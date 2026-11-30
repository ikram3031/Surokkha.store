import { SectionBackground } from '@/components/SectionBackground'
import { SectionHeading } from '@/components/SectionHeading'
import { L } from '@/lib/i18n'

export const tips = [
  {
    title: L('Check the expiry date', 'মেয়াদ শেষের তারিখ দেখে নিন'),
    desc: L('Always check the expiry date printed on the factory-sealed box before use.', 'ব্যবহারের আগে ফ্যাক্টরি-সিল্ড বক্সে ছাপা মেয়াদের তারিখ দেখে নিন।'),
  },
  {
    title: L('Verify factory seal', 'ফ্যাক্টরি সিল যাচাই করুন'),
    desc: L('Ensure every individual wrapper is completely intact and properly sealed for optimal hygiene.', 'সর্বোচ্চ স্বাস্থ্যবিধি নিশ্চিত করতে প্রতিটি প্যাক অক্ষত ও সঠিকভাবে সিল করা আছে কিনা দেখে নিন।'),
  },
  {
    title: L('Store in a cool, dry place', 'ঠান্ডা ও শুকনো জায়গায় রাখুন'),
    desc: L('Keep personal care packs away from direct sunlight and high heat to maintain best quality.', 'সর্বোত্তম মান বজায় রাখতে পার্সোনাল কেয়ার প্যাক সরাসরি রোদ ও অতিরিক্ত তাপ থেকে দূরে রাখুন।'),
  },
]

export function SafeUse() {
  return (
    <section className="relative overflow-hidden bg-secondary">
      <SectionBackground name="safe-use" />
      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-2">
        <div>
          <SectionHeading
            title={L('Three things to know about proper care', 'সঠিক যত্নে যে ৩টি বিষয় জানা জরুরি')}
            subtitle={L('Keep these simple quality and storage guidelines in mind for the best everyday personal care experience.', 'সেরা মান ও নিরাপদ অভিজ্ঞতার জন্য কেনার ও সংরক্ষণের সময় এই তিনটি বিষয় মনে রাখুন।')}
          />
        </div>
        <ol className="space-y-4">
          {tips.map((tip) => (
            <li key={tip.title} className="rounded-2xl bg-background p-5">
              <h3 className="font-semibold">{tip.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tip.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
