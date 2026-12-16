import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  SITE_CONFIGS_API,
  extractSiteConfigsList,
  extractUploadedUrl,
} from '@/pages/dashboard/settings/whiteLabel/whiteLabelUtils';
import { toast } from 'sonner';

export const SITES_QUERY_KEY = ['site-configs'];

// Fetches all configured storefronts from SiteConfigModel and exposes CRUD mutations
export const useSitesData = () => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SITES_QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get(SITE_CONFIGS_API);
      return extractSiteConfigsList(res);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post(SITE_CONFIGS_API, payload);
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
      const res = await apiClient.put(`${SITE_CONFIGS_API}/${id}`, payload);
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
      const res = await apiClient.patch(`${SITE_CONFIGS_API}/${site._id}/status`, {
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

  const uploadAsset = async (siteId, file, fieldKey) => {
    if (!siteId || !file) return '';
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File must be under 10MB');
      return '';
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('field', fieldKey);
    const res = await apiClient.post(`${SITE_CONFIGS_API}/${siteId}/upload`, formData, {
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
    uploadAsset,
  };
};
