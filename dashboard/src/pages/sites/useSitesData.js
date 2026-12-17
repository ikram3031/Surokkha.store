import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  extractStorefrontsList,
  extractUploadedUrl,
} from './siteUtils';
import { toast } from 'sonner';

export const STOREFRONTS_API = '/api/v2/storefronts';
export const SITES_QUERY_KEY = ['storefronts'];

// Fetches all configured storefronts from the storefronts collection via Service API and exposes CRUD mutations
export const useSitesData = () => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SITES_QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get(STOREFRONTS_API);
      return extractStorefrontsList(res);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post(STOREFRONTS_API, payload);
      return res.data?.data || res.data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: SITES_QUERY_KEY });
      toast.success(`Created "${created?.name || 'Storefront'}" (${created?.domain || ''})`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to create storefront');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await apiClient.put(`${STOREFRONTS_API}/${id}`, payload);
      return res.data?.data || res.data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: SITES_QUERY_KEY });
      toast.success(`Saved changes for ${updated?.name || 'storefront'}`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save storefront changes');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (site) => {
      const nextStatus = site.status === 'inactive' ? 'active' : 'inactive';
      const res = await apiClient.patch(`${STOREFRONTS_API}/${site._id}/status`, {
        status: nextStatus,
      });
      return res.data?.data || res.data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: SITES_QUERY_KEY });
      toast.success(`${updated?.name || 'Storefront'} marked as ${updated?.status === 'active' ? 'Active' : 'Draft'}`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update storefront status');
    },
  });

  const testMetaPixelMutation = useMutation({
    mutationFn: async ({ id, pixelId, accessToken, testEventCode }) => {
      const res = await apiClient.post(`${STOREFRONTS_API}/${id}/pixel/test`, {
        pixelId,
        accessToken,
        testEventCode,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SITES_QUERY_KEY });
    },
  });

  const uploadAsset = async (siteId, file, fieldKey) => {
    if (!siteId || !file) return '';
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File must be under 10MB');
      return '';
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('field', fieldKey);
    const res = await apiClient.post(`${STOREFRONTS_API}/${siteId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const url = extractUploadedUrl(res);
    if (url) {
      toast.success('Asset uploaded');
    } else {
      toast.error('Upload completed but no asset URL was returned');
    }
    return url;
  };

  return {
    sites: query.data || [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    createMutation,
    updateMutation,
    toggleStatusMutation,
    testMetaPixelMutation,
    uploadAsset,
  };
};
