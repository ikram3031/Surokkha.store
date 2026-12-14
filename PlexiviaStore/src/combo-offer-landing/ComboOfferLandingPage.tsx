import React, { useEffect } from 'react';
import ComboOfferView from './ComboOfferView.jsx';
import { initPixel } from '@offer/lib/pixel';

// Standalone /combo-offer landing page ported from SurokkhaShop
const ComboOfferLandingPage: React.FC = () => {
  useEffect(() => {
    initPixel();
  }, []);

  return (
    <div className="combo-offer-root w-full">
      <ComboOfferView />
    </div>
  );
};

export default ComboOfferLandingPage;
