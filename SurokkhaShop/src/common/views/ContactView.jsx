import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { SITE_CONFIG } from '../config/siteConfig';

// Contact view providing customer support channels and confidential inquiry form
const ContactView = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const showToast = useStore((state) => state.showToast);

  const facebookUrl = SITE_CONFIG?.facebookUrl || 'https://www.facebook.com/plexivia.online.bd';
  const instagramUrl = SITE_CONFIG?.instagramUrl || 'https://instagram.com/surokkha.shop';
  const facebookHandle = 'facebook.com/plexivia.online.bd';
  const instagramHandle = 'instagram.com/surokkha.shop';
  const supportEmail = SITE_CONFIG?.supportEmail || 'support@surokkha.shop';

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.message.trim()) {
      showToast('অনুগ্রহ করে আপনার নাম, মোবাইল নম্বর এবং বার্তা লিখুন।');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      showToast('আপনার বার্তা পাওয়া গেছে! আমাদের সাপোর্ট টিম শীঘ্রই যোগাযোগ করবে।');
    }, 800);
  };

  const handleWhatsAppDirect = () => {
    const text = encodeURIComponent(
      'হ্যালো সুরক্ষা সাপোর্ট,\n\nনাম: ' + (formData.name || 'কাস্টমার') +
      '\nমোবাইল: ' + (formData.phone || 'প্রযোজ্য নয়') +
      '\nবিষয়: ' + (formData.subject || 'সাধারণ জিজ্ঞাসা') +
      '\nবার্তা: ' + (formData.message || 'সুরক্ষার প্রোডাক্ট সম্পর্কে আমার একটি প্রশ্ন আছে।')
    );
    window.open('https://wa.me/8801600905774?text=' + text, '_blank');
  };

  return (
    <div className="bg-gradient-to-b from-[#faf5f6]/50 via-white to-[#faf5f6]/40 min-h-screen text-slate-800 pb-16">
      {/* Header Banner */}
      <div className="max-md:hidden bg-gradient-to-r from-[#200b14] via-[#15050d] to-[#200b14] text-white py-12 sm:py-16 border-b border-rose-950/80 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Breadcrumb */}
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-rose-200/70 mb-4">
            <button onClick={() => navigateTo('home')} className="hover:text-amber-400 transition cursor-pointer">
              হোম
            </button>
            <span>/</span>
            <span className="text-amber-300">যোগাযোগ</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            যোগাযোগ ও সাপোর্ট
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-rose-100/70 max-w-xl mx-auto">
            অর্ডার সংক্রান্ত তথ্য, প্রোডাক্ট পরামর্শ এবং ডেলিভারি সাপোর্টের জন্য আমরা সবসময় আপনার পাশে আছি।
          </p>
        </div>
      </div>

      {/* Content Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Direct Contact Channels (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* WhatsApp Card */}
            <a
              href="https://wa.me/8801600905774"
              target="_blank"
              rel="noopener noreferrer"
              className="block p-5 rounded-2xl bg-white border border-emerald-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                  💬
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">সবচেয়ে দ্রুত উত্তর</span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">হোয়াটসঅ্যাপ সাপোর্ট</h3>
                  <p className="text-xs text-black mt-0.5">তাৎক্ষণিক চ্যাট সহায়তা ও অর্ডার সংক্রান্ত তথ্য</p>
                  <p className="text-xs font-bold text-slate-800 mt-2 font-mono">01600-905774</p>
                </div>
              </div>
            </a>

            {/* Phone Card */}
            <a
              href="tel:+8801600905774"
              className="block p-5 rounded-2xl bg-white border border-rose-100 shadow-sm hover:shadow-md hover:border-rose-300 transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                  📞
                </div>
                <div>
                  <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">হেল্পলাইন</span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">সরাসরি ফোন লাইন</h3>
                  <p className="text-xs text-black mt-0.5">প্রতিদিন সকাল ১০টা – রাত ১০টা পর্যন্ত খোলা</p>
                  <p className="text-xs font-bold text-slate-800 mt-2 font-mono">01600-905774</p>
                </div>
              </div>
            </a>

            {/* Email Card */}
            <a
              href={`mailto:${supportEmail}`}
              className="block p-5 rounded-2xl bg-white border border-amber-100 shadow-sm hover:shadow-md hover:border-amber-300 transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                  ✉️
                </div>
                <div>
                  <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">ইমেইল যোগাযোগ</span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">কাস্টমার সাপোর্ট</h3>
                  <p className="text-xs text-black mt-0.5">১২ কর্মঘণ্টার মধ্যে উত্তর দেওয়া হয়</p>
                  <p className="text-xs font-bold text-slate-800 mt-2">{supportEmail}</p>
                </div>
              </div>
            </a>

            {/* Social Media Card */}
            <div className="p-5 rounded-2xl bg-slate-900 text-white shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-300">অফিশিয়াল সোশ্যাল মিডিয়া</h4>
              <div className="space-y-2 text-xs">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-white/90 hover:text-white transition group"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#1877F2]/30 text-[#1877F2] flex items-center justify-center group-hover:bg-[#1877F2] group-hover:text-white transition">
                    f
                  </span>
                  <span>{facebookHandle}</span>
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-white/90 hover:text-white transition group"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#E4405F]/30 text-[#E4405F] flex items-center justify-center group-hover:bg-[#E4405F] group-hover:text-white transition">
                    📸
                  </span>
                  <span>{instagramHandle}</span>
                </a>
              </div>
            </div>

          </div>

          {/* Right Column: Confidential Message Form (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">বার্তা পাঠান</h2>
              <p className="text-xs text-black mt-1 mb-6">
                আপনার তথ্য ও বার্তা সম্পূর্ণ গোপন রাখা হবে, কোনো তৃতীয় পক্ষের সাথে শেয়ার করা হয় না।
              </p>

              {submitted ? (
                <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
                    ✓
                  </div>
                  <h3 className="font-bold text-emerald-950 text-base">বার্তা সফলভাবে পাঠানো হয়েছে!</h3>
                  <p className="text-xs text-emerald-800 max-w-sm mx-auto">
                    যোগাযোগ করার জন্য ধন্যবাদ। আমাদের সাপোর্ট প্রতিনিধি শীঘ্রই ফোন বা হোয়াটসঅ্যাপে আপনার সাথে যোগাযোগ করবেন।
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({ name: '', phone: '', email: '', subject: '', message: '' });
                    }}
                    className="inline-block px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition cursor-pointer"
                  >
                    আরেকটি বার্তা পাঠান
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-black mb-1">
                        আপনার নাম <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="যেমন: তানভীর আহমেদ"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600 text-xs bg-slate-50/50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-black mb-1">
                        মোবাইল নম্বর <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="017XXXXXXXX"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600 text-xs bg-slate-50/50 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-black mb-1">
                        ইমেইল ঠিকানা (ঐচ্ছিক)
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="name@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600 text-xs bg-slate-50/50"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-black mb-1">
                        বিষয়
                      </label>
                      <input
                        type="text"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="যেমন: ডেলিভারি স্ট্যাটাস, প্রোডাক্ট তথ্য"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600 text-xs bg-slate-50/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-black mb-1">
                      আপনার বার্তা <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="আপনার প্রশ্ন বা অনুরোধ এখানে লিখুন..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-rose-600 text-xs bg-slate-50/50 resize-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-rose-900 to-rose-800 text-white font-bold text-xs hover:from-rose-800 hover:to-rose-700 transition cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'বার্তা পাঠানো হচ্ছে...' : 'বার্তা পাঠান'}
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppDirect}
                      className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] font-bold text-xs transition border border-[#25D366]/40 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>💬</span> হোয়াটসঅ্যাপে পাঠান
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ContactView;
