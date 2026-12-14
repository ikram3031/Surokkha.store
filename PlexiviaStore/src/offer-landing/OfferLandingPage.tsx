import React, { useEffect } from 'react';
import './offerTheme.css';
import { OfferHome } from './components/OfferHome';
import { initPixel } from './lib/pixel';

// Standalone /offer landing page ported from SurokkhaStore with scoped light palette tokens
const OfferLandingPage: React.FC = () => {
  useEffect(() => {
    initPixel();
  }, []);

  return (
    <div className="offer-landing-root w-full">
      <OfferHome />
    </div>
  );
};

export default OfferLandingPage;
