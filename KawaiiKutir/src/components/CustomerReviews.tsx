import React, { useMemo, useState } from 'react';
import { Star, Heart, Quote, ThumbsUp, ShoppingBag } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import { useSiteConfig } from '../context/SiteConfigContext';

interface Testimonial {
  id: string;
  author: string;
  avatar: string;
  location: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  purchasedItem: string;
  productImage: string;
  category: string;
  likes: number;
  verified: boolean;
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: '1',
    author: 'Aimi K.',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    location: 'Tokyo, Japan',
    rating: 5,
    date: '2 days ago',
    title: 'Absolute squishy perfection! 💖',
    comment: 'Literally the softest bunny plushie I own! The cloud cotton fill feels amazing and I sleep holding it every single night. The sakura pink color matched my room setup completely!',
    purchasedItem: 'Dreamy Cottontail Bunny Soft Plushie',
    productImage: '/assets/Products/BunnyPlush_Raw (1).png',
    category: 'plushies',
    likes: 24,
    verified: true,
  },
  {
    id: '2',
    author: 'Chloe M.',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
    location: 'California, USA',
    rating: 5,
    date: '1 week ago',
    title: 'Adorable packaging & fast shipping! 📦✨',
    comment: 'My order arrived super quickly and was packed with free stickers and sweet custom tissue paper. The stationery pens write smooth with zero ink bleeding!',
    purchasedItem: 'Pastel Pink Duo Aesthetic Journaling Kit',
    productImage: '/assets/Products/PinkDuo_1_1 (1).png',
    category: 'stationery',
    likes: 18,
    verified: true,
  },
  {
    id: '3',
    author: 'Sora Y.',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&auto=format&fit=crop&q=80',
    location: 'Seoul, South Korea',
    rating: 5,
    date: '3 days ago',
    title: 'The cutest desk companions ever!',
    comment: 'These figurines look so charming on my desk right under my monitor! The paint quality and matte finish are top notch. Worth every penny!',
    purchasedItem: 'Kawaii Cat & Dog Cute Desktop Statues',
    productImage: '/assets/Products/CatDog (1).png.png',
    category: 'desk-decor',
    likes: 31,
    verified: true,
  },
  {
    id: '4',
    author: 'Hannah P.',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80',
    location: 'London, UK',
    rating: 5,
    date: '5 days ago',
    title: 'Unboxed my dream Hello Kitty collectible! 🎀',
    comment: 'Got the bakery series blind box and opened the rare Hello Kitty pastry chef figure! The details are so tiny and precise. Definitely ordering more!',
    purchasedItem: 'Hello Kitty & Friends Mystery Blind Box',
    productImage: '/assets/Products/HelloKitty (1).png.png',
    category: 'blind-boxes',
    likes: 42,
    verified: true,
  },
  {
    id: '5',
    author: 'Elena R.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    location: 'Toronto, Canada',
    rating: 5,
    date: '2 weeks ago',
    title: 'Fits my iPad, laptop & looks so aesthetic!',
    comment: 'The fleece lambswool material is ridiculously soft. I get compliments from everyone at university. The zip pocket keeps my keys safe too!',
    purchasedItem: 'Kawaii Fluffy Cloud Lambswool Tote Bag',
    productImage: '/assets/Products/Tote (1).png',
    category: 'accessories',
    likes: 15,
    verified: true,
  },
  {
    id: '6',
    author: 'Mei-Ling L.',
    avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=120&auto=format&fit=crop&q=80',
    location: 'Sydney, Australia',
    rating: 5,
    date: '1 day ago',
    title: 'Keeps my boba cold all afternoon 🧋',
    comment: 'Double walled insulated straw bottle that actually doesn’t leak in my backpack! Super cute design and very easy to clean.',
    purchasedItem: 'Kawaii Pastel Boba & Tea Waterbottle',
    productImage: '/assets/Products/BPW-W01 (1).png',
    category: 'drinkware',
    likes: 27,
    verified: true,
  },
];

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All Reviews' },
  { id: 'plushies', label: '🧸 Plushies' },
  { id: 'stationery', label: '✏️ Stationery' },
  { id: 'desk-decor', label: '🌸 Desk Decor' },
  { id: 'blind-boxes', label: '🎁 Blind Boxes' },
];

export const CustomerReviews: React.FC = () => {
  const { reviews, siteConfig } = useSiteConfig();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const sourceTestimonials = useMemo<Testimonial[]>(() => {
    if (reviews.length === 0) return TESTIMONIALS;
    return reviews.map((rev, idx) => ({
      id: rev.id || `rev-${idx}`,
      author: rev.userName,
      avatar: rev.avatar,
      location: 'Verified Buyer',
      rating: rev.rating,
      date: rev.date,
      title: `${siteConfig.name} Verified Review`,
      comment: rev.comment,
      purchasedItem: siteConfig.name,
      productImage: rev.image || '/assets/Products/BunnyPlush_Raw (1).png',
      category: 'all',
      likes: 10 + idx,
      verified: rev.verifiedPurchase,
    }));
  }, [reviews, siteConfig.name]);

  const [likesState, setLikesState] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    TESTIMONIALS.forEach((t) => {
      initial[t.id] = t.likes;
    });
    return initial;
  });
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  const handleLike = (id: string) => {
    setLikesState((prev) => {
      const isLiked = likedIds.has(id);
      const current = prev[id] ?? 10;
      const nextLikes = isLiked ? current - 1 : current + 1;
      return { ...prev, [id]: nextLikes };
    });

    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredTestimonials =
    selectedCategory === 'all'
      ? sourceTestimonials
      : sourceTestimonials.filter((t) => t.category === selectedCategory || t.category === 'all');

  return (
    <section className="py-16 bg-gradient-to-b from-pink-50/50 via-white to-pink-50/30 border-t border-b border-pink-100/60 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Title Section */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Loved by <span className="text-pink-500 underline decoration-pink-300 decoration-wavy decoration-2">Kawaii Enthusiasts</span> Worldwide 🌸
          </h2>

          <p className="text-gray-600 text-base sm:text-lg">
            Over 10,000+ happy collectors and plushie lovers trust Kawaii Kutir for authentic, cozy, and high-quality aesthetic goods.
          </p>

          <div className="pt-1 flex items-center justify-center gap-2 text-sm text-gray-700 font-medium">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <span className="font-bold text-gray-900">4.9 / 5.0</span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-600">2,500+ Customer Reviews</span>
          </div>
        </div>

        {/* Filter Category Tabs */}
        <div className="flex items-center justify-center gap-2 flex-wrap mb-10">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-pink-500 text-white shadow-md shadow-pink-500/25 scale-105'
                  : 'bg-white text-gray-600 hover:bg-pink-50 hover:text-pink-600 border border-pink-100/80 shadow-2xs'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredTestimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white rounded-3xl p-6 shadow-sm hover:shadow-md border border-pink-100/80 flex flex-col justify-between transition-all duration-300 relative group hover:-translate-y-1"
            >
              <Quote className="absolute top-6 right-6 w-8 h-8 text-pink-100 group-hover:text-pink-200 transition-colors pointer-events-none" />

              <div>
                {/* Author Info */}
                <div className="flex items-center gap-3 mb-4">
                  <OptimizedImage
                    src={testimonial.avatar}
                    alt={testimonial.author}
                    className="w-12 h-12 rounded-full object-cover border-2 border-pink-200 shadow-2xs shrink-0"
                    aspectRatio="aspect-square"
                  />

                  <div>
                    <h3 className="font-bold text-gray-900 text-base">{testimonial.author}</h3>
                    <p className="text-xs text-gray-500">{testimonial.location} • {testimonial.date}</p>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                {/* Review Title & Body */}
                <h4 className="font-bold text-gray-900 text-base mb-2 group-hover:text-pink-600 transition-colors">
                  {testimonial.title}
                </h4>
                <p className="text-gray-600 text-sm leading-relaxed mb-6">
                  "{testimonial.comment}"
                </p>
              </div>

              {/* Bottom Footer: Product Tag & Like Counter */}
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <div className="flex items-center gap-3 bg-pink-50/50 hover:bg-pink-50 p-2 rounded-2xl transition-colors border border-pink-100/60">
                  <OptimizedImage
                    src={testimonial.productImage}
                    alt={testimonial.purchasedItem}
                    className="w-10 h-10 rounded-xl object-contain bg-white p-1 border border-pink-100 flex-shrink-0"
                    aspectRatio="aspect-square"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-[11px] font-medium text-pink-600">
                      <ShoppingBag className="w-3 h-3" />
                      <span>Purchased item</span>
                    </div>
                    <p className="text-xs font-semibold text-gray-800 truncate">
                      {testimonial.purchasedItem}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1 text-pink-500 font-medium">
                    <Heart className="w-3.5 h-3.5 fill-pink-500" /> Recommended
                  </span>

                  <button
                    onClick={() => handleLike(testimonial.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                      likedIds.has(testimonial.id)
                        ? 'bg-pink-100 text-pink-700 font-semibold'
                        : 'bg-gray-50 text-gray-600 hover:bg-pink-50 hover:text-pink-600'
                    }`}
                    aria-label="Helpful review count"
                  >
                    <ThumbsUp className={`w-3.5 h-3.5 ${likedIds.has(testimonial.id) ? 'fill-pink-600' : ''}`} />
                    <span>Helpful ({likesState[testimonial.id]})</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Trust Guarantee Banners */}
        <div className="mt-12 bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-xs flex flex-wrap items-center justify-around gap-6 text-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center font-bold text-xl">
              🌸
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-900 text-sm">100% Kawaii Guarantee</p>
              <p className="text-xs text-gray-500">Quality tested & carefully packaged</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xl">
              ✨
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-900 text-sm">Free Gifts Included</p>
              <p className="text-xs text-gray-500">Free stickers with every order</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xl">
              🚀
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-900 text-sm">Worldwide Tracked Shipping</p>
              <p className="text-xs text-gray-500">Express dispatch within 24 hours</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
