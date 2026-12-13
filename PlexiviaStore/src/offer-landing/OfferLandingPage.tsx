import React from 'react';
import './offerTheme.css';
import { OfferHome } from './components/OfferHome';

// Standalone /offer landing page ported from SurokkhaStore with scoped dark palette tokens
const OfferLandingPage: React.FC = () => (
  <div className="offer-landing-root w-full">
    <OfferHome />
  </div>
);

export default OfferLandingPage;
