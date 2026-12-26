import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { SITE_CONFIG, getSiteWhatsappUrl, getSiteTelUrl, getSitePhoneDisplay } from '../config/siteConfig';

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

  // Opens WhatsApp directly with pre-filled inquiry details from the form
  const handleWhatsAppDirect = () => {
    const message =
      'হ্যালো সুরক্ষা সাপোর্ট,\n\nনাম: ' + (formData.name || 'কাস্টমার') +
      '\nমোবাইল: ' + (formData.phone || 'প্রযোজ্য নয়') +
      '\nবিষয়: ' + (formData.subject || 'সাধারণ জিজ্ঞাসা') +
      '\nবার্তা: ' + (formData.message || 'সুরক্ষার প্রোডাক্ট সম্পর্কে আমার একটি প্রশ্ন আছে।');
    window.open(getSiteWhatsappUrl(message), '_blank');
  };

  return (
    <div className="bg-gradient-to-b from-[#faf5f6]/50 via-white to-[#faf5f6]/40 min-h-screen text-slate-800 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#200b14] via-[#15050d] to-[#200b14] text-white py-8 md:py-16 border-b border-rose-950/80 relative overflow-hidden">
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
              href={getSiteWhatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-5 rounded-2xl bg-white border border-emerald-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.52 3.48A11.86 11.86 0 0012.06 0C5.47 0 .12 5.35.12 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.26-1.64a11.9 11.9 0 005.8 1.48h.01c6.59 0 11.94-5.35 11.94-11.94 0-3.19-1.24-6.19-3.49-8.42zM12.06 21.82h-.01a9.87 9.87 0 01-5.04-1.38l-.36-.21-3.72.97.99-3.62-.24-.37a9.86 9.86 0 01-1.52-5.27c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 012.9 7c0 5.46-4.44 9.9-9.9 9.9zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                  </svg>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">সবচেয়ে দ্রুত উত্তর</span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">হোয়াটসঅ্যাপ সাপোর্ট</h3>
                  <p className="text-xs text-black mt-0.5">তাৎক্ষণিক চ্যাট সহায়তা ও অর্ডার সংক্রান্ত তথ্য</p>
                  <p className="text-xs font-bold text-slate-800 mt-2 font-mono">{getSitePhoneDisplay()}</p>
                </div>
              </div>
            </a>

            {/* Phone Card */}
            <a
              href={getSiteTelUrl()}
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
                  <p className="text-xs font-bold text-slate-800 mt-2 font-mono">{getSitePhoneDisplay()}</p>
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
                  <span className="w-7 h-7 rounded-lg bg-[#1877F2]/25 text-[#1877F2] flex items-center justify-center group-hover:bg-[#1877F2] group-hover:text-white transition">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22.675 0h-21.35C.595 0 0 .595 0 1.325v21.351C0 23.405.595 24 1.325 24h11.495v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116C23.405 24 24 23.405 24 22.676V1.325C24 .595 23.405 0 22.675 0z" />
                    </svg>
                  </span>
                  <span>{facebookHandle}</span>
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-white/90 hover:text-white transition group"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#E4405F]/25 text-[#E4405F] flex items-center justify-center group-hover:bg-[#E4405F] group-hover:text-white transition">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </span>
                  <span>{instagramHandle}</span>
                </a>
              </div>
            </div>

          </div>

          {/* Right Column: Confidential Message Form (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">যোগাযোগ করুন</h2>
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
                      {isSubmitting ? 'বার্তা পাঠানো হচ্ছে...' : 'যোগাযোগ করুন'}
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppDirect}
                      className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] font-bold text-xs transition border border-[#25D366]/40 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M20.52 3.48A11.86 11.86 0 0012.06 0C5.47 0 .12 5.35.12 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.26-1.64a11.9 11.9 0 005.8 1.48h.01c6.59 0 11.94-5.35 11.94-11.94 0-3.19-1.24-6.19-3.49-8.42zM12.06 21.82h-.01a9.87 9.87 0 01-5.04-1.38l-.36-.21-3.72.97.99-3.62-.24-.37a9.86 9.86 0 01-1.52-5.27c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 012.9 7c0 5.46-4.44 9.9-9.9 9.9zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                      </svg>
                      <span>হোয়াটসঅ্যাপে পাঠান</span>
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
