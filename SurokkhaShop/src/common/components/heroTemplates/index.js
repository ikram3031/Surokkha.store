import HeroTemplateOne from './HeroTemplateOne';
import HeroTemplateTwo from './HeroTemplateTwo';
import HeroTemplateThree from './HeroTemplateThree';
import HeroTemplateFour from './HeroTemplateFour';
import HeroTemplateFive from './HeroTemplateFive';

export const HERO_TEMPLATES = {
  slider1: HeroTemplateOne,
  slider2: HeroTemplateTwo,
  slider3: HeroTemplateThree,
  slider4: HeroTemplateFour,
  slider5: HeroTemplateFive,
};

// Returns the template component for a stored settings.template value, or null for the coded banners
export const getHeroTemplate = (value) => HERO_TEMPLATES[value] || null;
