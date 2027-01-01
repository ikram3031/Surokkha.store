import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

const KEY = ['courier-providers'];

// Courier integrations and which ones the Owner has switched on
export function useCourierProviders() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await apiClient.get('/api/v1/courier/providers')).data?.data || { couriers: [], enabledCouriers: [] },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

// True while loading so courier UI does not flicker away; false once the courier is known to be off
export function useCourierEnabled(key) {
  const { data, isLoading, isError } = useCourierProviders();
  if (isLoading || isError) return true;
  return (data?.enabledCouriers || []).includes(key);
}

export function useUpdateCourierProviders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (enabledCouriers) =>
      (await apiClient.put('/api/v1/courier/providers', { enabledCouriers })).data?.data,
    onSuccess: (data) => {
      if (data?.enabledCouriers) queryClient.setQueryData(KEY, data);
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Converts stored district records into Pathao city dropdown entries
const mapDistrictsToPathaoCities = (districts = []) =>
  districts
    .filter((d) => d?.cityId && d?.name)
    .map((d) => ({ city_id: d.cityId, city_name: d.name }));

// Converts stored thana records into Pathao zone dropdown entries
const mapThanasToPathaoZones = (thanas = []) =>
  thanas
    .filter((t) => t?.zoneId && t?.name)
    .map((t) => ({ zone_id: t.zoneId, zone_name: t.name }));

// Fetches Pathao cities with automatic fallback to synced districts when live Pathao API fails
export const fetchPathaoCitiesWithFallback = async () => {
  const [citiesRes, districtsRes] = await Promise.all([
    apiClient.get('/api/v1/courier/pathao/cities', { skipGlobalError: true }).catch(() => null),
    apiClient.get('/api/v1/courier/districts', { skipGlobalError: true }).catch(() => null),
  ]);
  const liveCities = Array.isArray(citiesRes?.data?.data) ? citiesRes.data.data : [];
  const districts = Array.isArray(districtsRes?.data?.data) ? districtsRes.data.data : [];
  const cities = liveCities.length > 0 ? liveCities : mapDistrictsToPathaoCities(districts);
  return { cities, districts };
};

// Fetches Pathao zones for a city with automatic fallback to synced thanas when live Pathao API fails
export const fetchPathaoZonesWithFallback = async (cityId, cachedDistricts = []) => {
  if (!cityId) return [];
  const liveRes = await apiClient
    .get(`/api/v1/courier/pathao/zones/${cityId}`, { skipGlobalError: true })
    .catch(() => null);
  const liveZones = Array.isArray(liveRes?.data?.data) ? liveRes.data.data : [];
  if (liveZones.length > 0) return liveZones;

  const thanasRes = await apiClient
    .get(`/api/v1/courier/districts/${cityId}/thanas`, { skipGlobalError: true })
    .catch(() => null);
  const thanas = Array.isArray(thanasRes?.data?.data) ? thanasRes.data.data : [];
  if (thanas.length > 0) return mapThanasToPathaoZones(thanas);

  const cached = cachedDistricts.find((d) => String(d?.cityId) === String(cityId));
  return mapThanasToPathaoZones(cached?.thanas || []);
};
