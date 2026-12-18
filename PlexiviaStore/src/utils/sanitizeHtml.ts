const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'meta',
  'link',
]);

// Sanitizes rich-text HTML by removing unsafe elements, event handlers, and dangerous URLs
export const sanitizeRichHtml = (rawHtml: string): string => {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]*>/g, '');
  }

  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const allElements = Array.from(doc.body.querySelectorAll('*'));

  for (const el of allElements) {
    const tag = el.tagName.toLowerCase();
    if (BLOCKED_TAGS.has(tag)) {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === 'href' || name === 'src') && (val.startsWith('javascript:') || val.startsWith('data:'))) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return doc.body.innerHTML;
};
