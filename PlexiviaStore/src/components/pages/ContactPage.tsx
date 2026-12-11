import React, { useState } from 'react';
import {
  Send,
  CheckCircle2,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Facebook,
  Instagram,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { PageHeader } from '../common/PageHeader';

// Renders the contact inquiry page wired to active tenant contact channels and message form
export const ContactPage: React.FC = () => {
  const { showNotification, submitContactMessage, isSubmittingContact } = useStore();
  const { siteConfig } = useSiteConfig();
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
    <div className="w-full bg-[var(--color-plexivia-surface)] pb-16">
      <PageHeader
        kicker="Customer Care"
        title={`Contact ${siteConfig.name}`}
        subtitle="Reach out via WhatsApp, phone, email, social channels, or send us a direct message"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Contact' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] rounded-2xl p-6 space-y-4">
              <h3 className="text-sm uppercase font-bold tracking-wider text-[var(--color-plexivia-white)]">
                Connect With Us
              </h3>

              <div className="p-4 rounded-xl bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] space-y-2">
                <div className="flex items-center gap-2 text-[#25D366] text-xs font-bold uppercase">
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Support</span>
                </div>
                <p className="text-xs text-[var(--color-plexivia-muted)]">
                  Chat directly with our support team for quick order updates, product questions, and availability.
                </p>
                <div className="pt-1.5">
                  <WhatsAppButton size="sm" variant="primary" />
                </div>
              </div>

              {siteConfig.contact.phone && (
                <div className="p-4 rounded-xl bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] space-y-2">
                  <div className="flex items-center gap-2 text-[var(--color-plexivia-cyan)] text-xs font-bold uppercase">
                    <Phone className="w-4 h-4" />
                    <span>Phone Call</span>
                  </div>
                  <p className="text-xs text-[var(--color-plexivia-muted)]">
                    Speak with us directly Saturday–Thursday, 10:00 AM – 8:00 PM.
                  </p>
                  <div className="pt-1">
                    <a
                      href={`tel:${siteConfig.contact.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-cyan)]/50 hover:border-[var(--color-plexivia-cyan)] text-xs font-semibold text-[var(--color-plexivia-white)] hover:text-[var(--color-plexivia-cyan)] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[var(--color-plexivia-cyan)]" />
                      <span>{siteConfig.contact.phone}</span>
                    </a>
                  </div>
                </div>
              )}

              {(siteConfig.contact.email || siteConfig.contact.address) && (
                <div className="p-4 rounded-xl bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] space-y-2.5 text-xs text-[var(--color-plexivia-muted)]">
                  {siteConfig.contact.email && (
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      className="flex items-center gap-2 text-[var(--color-plexivia-white)] hover:text-[var(--color-plexivia-cyan)] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[var(--color-plexivia-cyan)] shrink-0" />
                      <span>{siteConfig.contact.email}</span>
                    </a>
                  )}
                  {siteConfig.contact.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[var(--color-plexivia-cyan)] shrink-0" />
                      <span>{siteConfig.contact.address}</span>
                    </div>
                  )}
                </div>
              )}

              {(siteConfig.contact.facebookUrl || siteConfig.contact.instagramUrl) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  {siteConfig.contact.facebookUrl && (
                    <a
                      href={siteConfig.contact.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-xl bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] hover:border-[#1877F2]/60 flex items-center justify-between gap-3 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#1877F2]/15 border border-[#1877F2]/30 flex items-center justify-center text-[#1877F2]">
                          <Facebook className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[var(--color-plexivia-white)] group-hover:text-[var(--color-plexivia-cyan)] transition-colors">
                            Facebook
                          </div>
                          <div className="text-[11px] text-[var(--color-plexivia-muted)]">
                            Follow updates & drops
                          </div>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[var(--color-plexivia-muted)] group-hover:text-[var(--color-plexivia-cyan)]" />
                    </a>
                  )}

                  {siteConfig.contact.instagramUrl && (
                    <a
                      href={siteConfig.contact.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-xl bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] hover:border-[#E4405F]/60 flex items-center justify-between gap-3 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E4405F]/15 border border-[#E4405F]/30 flex items-center justify-center text-[#E4405F]">
                          <Instagram className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[var(--color-plexivia-white)] group-hover:text-[var(--color-plexivia-cyan)] transition-colors">
                            Instagram
                          </div>
                          <div className="text-[11px] text-[var(--color-plexivia-muted)]">
                            Explore daily lookbooks
                          </div>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-[var(--color-plexivia-muted)] group-hover:text-[var(--color-plexivia-cyan)]" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] rounded-2xl p-6 sm:p-8">
            {!isSubmitted ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-sm uppercase font-bold tracking-wider text-[var(--color-plexivia-cyan)]">
                  Send Us a Direct Message
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-plexivia-muted)] mb-1.5 uppercase">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border-light)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none rounded-xl px-4 py-3 text-sm text-[var(--color-plexivia-white)] placeholder-[var(--color-plexivia-muted)]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-plexivia-muted)] mb-1.5 uppercase">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border-light)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none rounded-xl px-4 py-3 text-sm text-[var(--color-plexivia-white)] placeholder-[var(--color-plexivia-muted)]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-plexivia-muted)] mb-1.5 uppercase">
                    Message
                  </label>
                  <textarea
                    rows={5}
                    required
                    placeholder="Tell us about your order or product question..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border-light)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none rounded-xl p-4 text-sm text-[var(--color-plexivia-white)] placeholder-[var(--color-plexivia-muted)]/50 resize-none"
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
                  className="w-full py-3.5 bg-[var(--color-plexivia-cyan)] hover:bg-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] font-bold text-sm rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                <div className="w-16 h-16 rounded-full bg-[var(--color-plexivia-green)]/20 border border-[var(--color-plexivia-green)] flex items-center justify-center text-[var(--color-plexivia-green)] mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-[var(--color-plexivia-white)] mb-2">
                  Message Sent!
                </h4>
                <p className="text-xs text-[var(--color-plexivia-muted)] max-w-sm mx-auto mb-6">
                  Thank you for reaching out,{' '}
                  <strong className="text-[var(--color-plexivia-white)]">{formData.name}</strong>.
                  The {siteConfig.name} team will reply to{' '}
                  <strong className="text-[var(--color-plexivia-cyan)]">{formData.email}</strong>{' '}
                  shortly.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="px-5 py-2 bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] text-[var(--color-plexivia-white)] text-xs font-semibold rounded-lg hover:border-[var(--color-plexivia-cyan)]"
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
