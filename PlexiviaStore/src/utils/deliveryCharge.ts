import { ThanaEntry } from '../data/districts';

const thanaCharges = new Map<string, number>();

const key = (district: string, thana: string) =>
  `${String(district || '').trim().toLowerCase()}|${String(thana || '').trim().toLowerCase()}`;

// Registers per-thana delivery charges returned by the locations API
export const registerThanaCharges = (district: string, thanas: ThanaEntry[]): void => {
  (thanas || []).forEach((t) => {
    if (t?.name && typeof t.deliveryCharge === 'number') {
      thanaCharges.set(key(district, t.name), t.deliveryCharge);
    }
  });
};

const SUBURB_KEYWORDS = ['savar', 'ashulia', 'dhamrai', 'keraniganj', 'nawabganj', 'dohar'];
const SUBURB_ZONES = [
  'jamgora', 'shimultola jamgora', 'baipail', 'hemayetpur', 'zirabo', 'zirani',
  'nischintapur', 'nobinagar', 'amin bazar', 'akran bazar', 'bakurta', 'epz',
  'kalampur', 'kholamura',
];

// Computes fallback delivery fee before thana charges load from backend
const fallbackCharge = (district: string, thana: string): number => {
  if (!district) return 70;
  if (district === 'dhaka') {
    return SUBURB_KEYWORDS.some((k) => thana.includes(k)) || SUBURB_ZONES.includes(thana) ? 90 : 70;
  }
  if (district === 'gazipur' || district === 'narayanganj') return 90;
  return 120;
};

// Returns delivery charge for the selected district and thana
export const getDeliveryCharge = (district?: string, thana?: string): number => {
  const d = String(district || '').trim().toLowerCase();
  const t = String(thana || '').trim().toLowerCase();
  const stored = thanaCharges.get(key(d, t));
  return stored ?? fallbackCharge(d, t);
};
