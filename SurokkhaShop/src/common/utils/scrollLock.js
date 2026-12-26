// Locks page scroll behind a drawer using the root element while html's scrollbar-gutter: stable prevents layout shift
export function setBodyScrollLocked(locked) {
  if (typeof document === 'undefined') return;
  const { documentElement } = document;
  if (locked) {
    if (documentElement.style.overflow === 'hidden') return;
    documentElement.style.overflow = 'hidden';
  } else {
    documentElement.style.overflow = '';
  }
}
