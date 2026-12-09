const env = typeof import.meta !== 'undefined'
  ? (import.meta as unknown as { env?: Record<string, string> }).env
  : undefined;

const defaultWhatsApp = env?.VITE_WHATSAPP_NUMBER || '8801700000000';

export const CONFIG = {
  brand: {
    name: 'PLEXIVIA',
    tagline: 'Curated Lifestyle Essentials',
    colors: {
      dark: '#0C1618',
      surface: '#122225',
      card: '#15272B',
      border: '#1E373D',
      cyan: '#58C1C3',
      green: '#97CC6F',
      white: '#F5F7F7',
    },
  },
  // Reusable WhatsApp contact configuration
  whatsAppNumber: defaultWhatsApp,
  whatsAppDefaultMessage:
    "Hi Plexivia, I have a question about your products or my order.",
  phoneNumber: env?.VITE_PHONE_NUMBER || `+${defaultWhatsApp}`,
  facebookUrl: env?.VITE_FACEBOOK_URL || 'https://www.facebook.com/plexivia.online',
  instagramUrl: env?.VITE_INSTAGRAM_URL || 'https://www.instagram.com/plexivia.online',
  currencySymbol: '৳ ',
};

export const getWhatsAppUrl = (customMessage?: string): string => {
  const message = encodeURIComponent(customMessage || CONFIG.whatsAppDefaultMessage);
  return `https://wa.me/${CONFIG.whatsAppNumber}?text=${message}`;
};
