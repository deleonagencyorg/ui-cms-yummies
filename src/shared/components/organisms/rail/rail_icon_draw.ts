/**
 * Draw-on animation for the sidebar rail's icons.
 *
 * Each sub-shape of an icon is dashed to its own path length, offset out of
 * view, then transitioned back to zero — so a glyph appears to be drawn
 * stroke by stroke. Ported from the "Dashboard Plataforma" design.
 *
 * Lives apart from the rail component because it is a DOM utility, not a
 * component, and because keeping it here lets it be exercised directly.
 */

const DRAWABLE_SELECTOR = 'path, line, polyline, circle, rect, ellipse';
const DRAW_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Seconds each sub-shape within one icon waits behind the previous one. */
const SHAPE_STAGGER = 0.06;

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Redraws one icon.
 * Sub-shapes are staggered, so a multi-stroke glyph builds up.
 */
export function drawIcon(svg: SVGSVGElement): void {
  svg.querySelectorAll<SVGGeometryElement>(DRAWABLE_SELECTOR).forEach((el, i) => {
    let length = 0;
    try {
      length = el.getTotalLength();
    } catch {
      // Not a measurable geometry node in this browser — leave it drawn.
    }
    if (!length) return;

    // Snap back to "undrawn" with no transition, force that style to land,
    // then transition out of it. Without the reflush the reset and the
    // animation collapse into one frame and nothing appears to move.
    el.style.transition = 'none';
    el.style.strokeDasharray = String(length);
    el.style.strokeDashoffset = String(length);
    void el.getBoundingClientRect();

    el.style.transition = `stroke-dashoffset 0.6s ${DRAW_EASE} ${i * SHAPE_STAGGER}s`;
    el.style.strokeDashoffset = '0';
  });
}
