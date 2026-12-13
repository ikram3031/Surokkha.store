import React, { useEffect, useState } from 'react';
import './offerTheme.css';
import { OfferHome } from './components/OfferHome';
import { subscribeToast } from './components/ui/toast';

// Standalone /offer landing page ported from PlexiviaStore into SurokkhaShop
const OfferLandingPage: React.FC = () => {
  const [notice, setNotice] = useState<{ id: number; type: string; message: string } | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const unsub = subscribeToast((item) => {
      setNotice(item);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(null), 3200);
    });
    return () => {
      unsub();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="offer-landing-root w-full">
      {notice && (
        <div
          role="status"
          className={`fixed left-1/2 top-4 z-[9999] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg ${
            notice.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {notice.message}
        </div>
      )}
      <OfferHome />
    </div>
  );
};

export default OfferLandingPage;
