import React from 'react';
import { resolveImage, useSlideCta } from './sliderShared';

// Full-bleed banner for a slide that carries an image and no copy
const ImageOnlySlide = ({ slide, rounded = false }) => {
  const runCta = useSlideCta();
  const image = resolveImage(slide.image);
  if (!image) return null;

  return (
    <img
      src={image}
      alt={slide.imageAlt || 'Hero banner'}
      onClick={() => runCta(slide.ctaLink)}
      draggable="false"
      loading="eager"
      className={`h-full w-full object-cover object-center ${rounded ? 'rounded-[24px]' : ''} ${slide.ctaLink ? 'cursor-pointer' : ''}`}
    />
  );
};

export default ImageOnlySlide;
