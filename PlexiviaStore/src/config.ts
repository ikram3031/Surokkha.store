export const CONFIG = {
  brand: {
    name: 'Plexivia.online',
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
  whatsAppNumber: '8801600905774',
  whatsAppDefaultMessage:
    'Hi Plexivia, I have a question about your products or my order.',
  phoneNumber: '+8801600905774',
  facebookUrl: 'https://www.facebook.com/plexivia.online',
  instagramUrl: 'https://www.instagram.com/plexivia.online',
  currencySymbol: '৳ ',
};

// Builds a WhatsApp chat URL with an encoded message
export const getWhatsAppUrl = (customMessage?: string): string => {
  const message = encodeURIComponent(customMessage || CONFIG.whatsAppDefaultMessage);
  return `https://wa.me/${CONFIG.whatsAppNumber}?text=${message}`;
};
