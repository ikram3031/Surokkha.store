import { useLayoutEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { applyAppearance, clearAppearance, readStoredAppearance } from '@/lib/appearance';

// Applies the signed-in user's own colour and roundness, and drops it again once they log out
const UserAppearance = () => {
  const { user, isLoading } = useAuth();
  const saved = user?.preferences?.appearance;
  const appearance = saved ?? (isLoading ? readStoredAppearance() : null);

  const componentStylesKey = JSON.stringify(appearance?.componentStyles || {});
  const motionKey = JSON.stringify(appearance?.motion || {});

  useLayoutEffect(() => {
    if (appearance) applyAppearance(appearance);
    else clearAppearance();
  }, [appearance?.primaryColor, appearance?.secondaryColor, appearance?.radius, appearance?.background, appearance?.cardColor, appearance?.cardBorderColor, componentStylesKey, motionKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
};

export default UserAppearance;
