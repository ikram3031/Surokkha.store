import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export const DEFAULT_WHATSAPP_ACCOUNTS = [
  {
    accountId: 'default',
    name: 'Main Inbox',
    isDefault: true,
    status: 'disconnected',
    connectedPhone: null,
    qrDataUrl: null,
    lastError: null,
    unreadCount: 0,
  },
];

// Fetches configured WhatsApp inbox accounts with safe fallback to Main Inbox
export const useWhatsAppAccounts = (enabled = true) =>
  useQuery({
    queryKey: ['whatsapp-accounts'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/api/v2/whatsapp/accounts');
        const list = res.data?.data;
        return Array.isArray(list) && list.length > 0 ? list : DEFAULT_WHATSAPP_ACCOUNTS;
      } catch {
        return DEFAULT_WHATSAPP_ACCOUNTS;
      }
    },
    enabled,
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
    refetchIntervalInBackground: false,
  });
