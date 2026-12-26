import React from 'react';
import logoImg from '../asset/surokkha_logo_dark.png';

// Renders a full-viewport dark and primary-tinted overlay loader with smooth fade-out
const PageLoader = ({ visible = true }) => {
  return (
    <div
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#0b0a0e]/95 backdrop-blur-md select-none transition-opacity duration-300 ease-out ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      role="status"
      aria-live="polite"
      aria-busy={visible}
      aria-hidden={!visible}
      aria-label="Loading page content"
    >
      <span className="sr-only">Loading page content, please wait...</span>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(159,18,57,0.28),transparent_60%)]" />
      <div className="relative flex flex-col items-center gap-4">
        <img
          src={logoImg}
          alt="Surokkha"
          className="h-11 w-auto object-contain motion-safe:animate-pulse motion-reduce:animate-none"
        />
        <div className="h-1 w-32 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-rose-700 via-amber-300 to-rose-700 opacity-85 motion-safe:animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
};

export default PageLoader;
