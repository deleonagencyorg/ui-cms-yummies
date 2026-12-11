import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open dialogs, the topmost last. Only that one answers the keyboard. */
const stack: symbol[] = [];

/**
 * What every dialog needs: focus moves in and comes back on close, Tab stays
 * inside, the page behind does not scroll, and Escape closes the topmost one
 * when `onEscape` is given.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onEscape?: () => void) {
  const onEscapeRef = useRef(onEscape);
  useLayoutEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    const id = Symbol('dialog');
    const opener = document.activeElement as HTMLElement | null;
    if (stack.length === 0) document.body.style.overflow = 'hidden';
    stack.push(id);

    const card = ref.current;
    if (card && !card.contains(document.activeElement)) {
      (card.querySelector<HTMLElement>('[data-autofocus]') ?? card).focus({ preventScroll: true });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        onEscapeRef.current?.();
        return;
      }
      // A menu opened from the dialog lives outside it and keeps its own focus.
      const active = document.activeElement;
      if (e.key !== 'Tab' || !card?.contains(active)) return;
      const items = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (active === first || active === card)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(id), 1);
      if (stack.length === 0) document.body.style.overflow = '';
      opener?.focus?.({ preventScroll: true });
    };
  }, [ref]);
}
