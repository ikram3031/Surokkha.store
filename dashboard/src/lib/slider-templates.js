export const SLIDER_TEMPLATES = [
  { value: 'default', label: 'Default — Full-width Banner', description: 'Edge-to-edge banner with no text over it. Picked automatically when no template is chosen.' },
  { value: 'slider1', label: 'Slider 1 — Editorial Split', description: 'Ivory split layout with an arch stage and numbered progress bars.' },
  { value: 'slider2', label: 'Slider 2 — Cinematic', description: 'Full-bleed dark stage, centred copy, slow zoom and labelled tabs.' },
  { value: 'slider3', label: 'Slider 3 — Peek Carousel', description: 'Wide cards that slide sideways while the neighbours peek in.' },
  { value: 'slider4', label: 'Slider 4 — Side Index', description: 'Dark table-of-contents on the left, product stage on the right.' },
  { value: 'slider5', label: 'Slider 5 — Bento', description: 'Rotating main slide beside two fixed promo tiles.' },
];

export const DEFAULT_SLIDER_TEMPLATE = 'default';

// Returns the catalogue entry for a stored template value
export const getSliderTemplate = (value) =>
  SLIDER_TEMPLATES.find((item) => item.value === value) || SLIDER_TEMPLATES[0];
