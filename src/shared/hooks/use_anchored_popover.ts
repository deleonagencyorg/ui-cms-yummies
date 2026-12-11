import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Places a popover under `anchor`, moves focus into it, and closes it on an
 * outside press or Escape. Render the element with `position: fixed` in a
 * portal, so no scrolling ancestor clips it.
 */
export function useAnchoredPopover(anchor: HTMLElement, onClose: (refocus: boolean) => void) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el) return;
      const r = anchor.getBoundingClientRect();
      let top = r.bottom + 6;
      if (top + el.offsetHeight > window.innerHeight - 12) {
        top = Math.max(12, r.top - 6 - el.offsetHeight);
      }
      el.style.top = `${top}px`;
      el.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - el.offsetWidth - 12))}px`;
    };
    place();
    const onScroll = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) place();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [anchor]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, input, select')?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !anchor.contains(target)) onClose(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // A keyboard drag inside the popover uses Escape to cancel itself.
      if (e.key === 'Escape' && !e.defaultPrevented) onClose(true);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [anchor, onClose]);

  return ref;
}
