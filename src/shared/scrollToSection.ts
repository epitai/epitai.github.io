let highlightTimer: number | undefined;
let highlightedEl: HTMLElement | null = null;

/**
 * Fait défiler la page en douceur jusqu'à l'élément portant cet id,
 * le centre à l'écran (s'il tient dans la fenêtre) et l'illumine brièvement.
 */
export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;

  const isFullSection = id === 'hero' || el.scrollHeight > window.innerHeight * 0.9;
  el.scrollIntoView({ behavior: 'smooth', block: isFullSection ? 'start' : 'center' });

  if (id === 'hero') return;

  if (highlightedEl) {
    highlightedEl.classList.remove('section-highlight');
  }
  if (highlightTimer) {
    window.clearTimeout(highlightTimer);
  }

  // Force un reflow pour rejouer l'animation si on reclique sur le même lien
  void el.offsetWidth;
  el.classList.add('section-highlight');
  highlightedEl = el;

  highlightTimer = window.setTimeout(() => {
    el.classList.remove('section-highlight');
    if (highlightedEl === el) highlightedEl = null;
  }, 1900);
}
