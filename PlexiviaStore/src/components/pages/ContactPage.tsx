import React, { useState } from 'react';
import {
  Send,
  CheckCircle2,
  MessageCircle,
  Phone,
  Facebook,
  Instagram,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { PageHeader } from '../common/PageHeader';
import { CONFIG } from '../../config';

// Renders the contact inquiry page with WhatsApp, Phone, Facebook, Instagram sections and message form
export const ContactPage: React.FC = () => {
  const { showNotification, submitContactMessage, isSubmittingContact } = useStore();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });

  // Handles contact form submission to the central backend API
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      await submitContactMessage({
        name: formData.name,
        email: formData.email,
        message: formData.message,
      });
      setIsSubmitted(true);
      showNotification('Thank you! Your message has been received.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit message. Please try again.');
    }
  };

  return (
    <div className="w-full bg-[#0C1618] pb-16">
      <PageHeader
        kicker="Customer Care"
        title="Contact Plexivia"
        subtitle="Reach out via WhatsApp, phone, Facebook, Instagram, or send us a direct message"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Contact' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Direct Channels on Left: WhatsApp, Phone, Facebook, Instagram */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#122225] border border-[#1E373D] rounded-2xl p-6 space-y-4">
              <h3 className="text-sm uppercase font-bold tracking-wider text-[#F5F7F7]">
                Connect With Us
              </h3>

              {/* 1. WhatsApp */}
              <div className="p-4 rounded-xl bg-[#15272B] border border-[#1E373D] space-y-2">
                <div className="flex items-center gap-2 text-[#25D366] text-xs font-bold uppercase">
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Support</span>
                </div>
                <p className="text-xs text-[#94AFB5]">
                  Chat directly with our support team for quick order updates, product questions, and availability.
                </p>
                <div className="pt-1.5">
                  <WhatsAppButton size="sm" variant="primary" />
                </div>
              </div>

              {/* 2. Phone */}
              <div className="p-4 rounded-xl bg-[#15272B] border border-[#1E373D] space-y-2">
                <div className="flex items-center gap-2 text-[#58C1C3] text-xs font-bold uppercase">
                  <Phone className="w-4 h-4" />
                  <span>Phone Call</span>
                </div>
                <p className="text-xs text-[#94AFB5]">
                  Speak with us directly Saturday–Thursday, 10:00 AM – 8:00 PM.
                </p>
                <div className="pt-1">
                  <a
                    href={`tel:${CONFIG.phoneNumber.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#122225] border border-[#58C1C3]/50 hover:border-[#58C1C3] text-xs font-semibold text-[#F5F7F7] hover:text-[#58C1C3] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#58C1C3]" />
                    <span>{CONFIG.phoneNumber}</span>
                  </a>
                </div>
              </div>

              {/* 3. Facebook & 4. Instagram */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                <a
                  href={CONFIG.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-[#15272B] border border-[#1E373D] hover:border-[#1877F2]/60 flex items-center justify-between gap-3 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#1877F2]/15 border border-[#1877F2]/30 flex items-center justify-center text-[#1877F2]">
                      <Facebook className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#F5F7F7] group-hover:text-[#58C1C3] transition-colors">
                        Facebook
                      </div>
                      <div className="text-[11px] text-[#94AFB5]">
                        Follow updates & drops
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#94AFB5] group-hover:text-[#58C1C3]" />
                </a>

                <a
                  href={CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-[#15272B] border border-[#1E373D] hover:border-[#E4405F]/60 flex items-center justify-between gap-3 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#E4405F]/15 border border-[#E4405F]/30 flex items-center justify-center text-[#E4405F]">
                      <Instagram className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#F5F7F7] group-hover:text-[#58C1C3] transition-colors">
                        Instagram
                      </div>
                      <div className="text-[11px] text-[#94AFB5]">
                        Explore daily lookbooks
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#94AFB5] group-hover:text-[#58C1C3]" />
                </a>
              </div>
            </div>
          </div>

          {/* Contact Form on Right */}
          <div className="lg:col-span-7 bg-[#122225] border border-[#1E373D] rounded-2xl p-6 sm:p-8">
            {!isSubmitted ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-sm uppercase font-bold tracking-wider text-[#58C1C3]">
                  Send Us a Direct Message
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1.5 uppercase">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#F5F7F7] placeholder-[#94AFB5]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1.5 uppercase">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-4 py-3 text-sm text-[#F5F7F7] placeholder-[#94AFB5]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1.5 uppercase">
                    Message
                  </label>
                  <textarea
                    rows={5}
                    required
                    placeholder="Tell us about your order or product question..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl p-4 text-sm text-[#F5F7F7] placeholder-[#94AFB5]/50 resize-none"
                  />
                </div>

                {errorMessage && (
                  <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingContact}
                  className="w-full py-3.5 bg-[#58C1C3] hover:bg-[#97CC6F] text-[#0C1618] font-bold text-sm rounded-xl transition-all shadow-lg shadow-[#58C1C3]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingContact ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-[#97CC6F]/20 border border-[#97CC6F] flex items-center justify-center text-[#97CC6F] mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-[#F5F7F7] mb-2">Message Sent!</h4>
                <p className="text-xs text-[#94AFB5] max-w-sm mx-auto mb-6">
                  Thank you for reaching out, <strong className="text-[#F5F7F7]">{formData.name}</strong>. The Plexivia team will reply to <strong className="text-[#58C1C3]">{formData.email}</strong> shortly.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="px-5 py-2 bg-[#15272B] border border-[#1E373D] text-[#F5F7F7] text-xs font-semibold rounded-lg hover:border-[#58C1C3]"
                >
                  Send Another Message
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
