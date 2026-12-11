import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
  type ReactNode,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import './tooltip.css';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  children: ReactNode;
  content: ReactNode;
  position?: TooltipPosition;
  size?: 'sm' | 'md';
  delay?: number;
  disabled?: boolean;
  className?: string;
}

const ARROW_GAP = 8;

function getCoords(
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  position: TooltipPosition,
): { top: number; left: number } {
  switch (position) {
    case 'top':
      return {
        top: triggerRect.top - tooltipRect.height - ARROW_GAP,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
    case 'bottom':
      return {
        top: triggerRect.bottom + ARROW_GAP,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
    case 'left':
      return {
        top: triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2,
        left: triggerRect.left - tooltipRect.width - ARROW_GAP,
      };
    case 'right':
      return {
        top: triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2,
        left: triggerRect.right + ARROW_GAP,
      };
  }
}

function resolvePosition(
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  preferred: TooltipPosition,
): TooltipPosition {
  const fallbacks: TooltipPosition[] = ['top', 'bottom', 'right', 'left'];
  const ordered = [preferred, ...fallbacks.filter((p) => p !== preferred)];

  for (const pos of ordered) {
    const { top, left } = getCoords(triggerRect, tooltipRect, pos);
    const fits =
      top >= 4 &&
      left >= 4 &&
      top + tooltipRect.height <= window.innerHeight - 4 &&
      left + tooltipRect.width <= window.innerWidth - 4;
    if (fits) return pos;
  }

  return preferred;
}

export function Tooltip({
  children,
  content,
  position = 'top',
  size = 'sm',
  delay = 300,
  disabled = false,
  className = '',
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [resolved, setResolved] = useState<TooltipPosition>(position);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const showTimeout = useRef<ReturnType<typeof setTimeout>>(null);
  const hideTimeout = useRef<ReturnType<typeof setTimeout>>(null);
  const tooltipId = useId();

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tooltip = tooltipRef.current;
    if (!trigger || !tooltip) return;

    const triggerRect = trigger.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const best = resolvePosition(triggerRect, tooltipRect, position);
    const pos = getCoords(triggerRect, tooltipRect, best);

    setResolved(best);
    setCoords(pos);
  }, [position]);

  /* Once mounted (DOM ready), calculate position then show */
  useEffect(() => {
    if (!mounted) return;
    updatePosition();

    /* Brief frame delay so the browser paints at the correct position before animating in */
    const frame = requestAnimationFrame(() => {
      setVisible(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [mounted, updatePosition]);

  /* Reposition on scroll / resize while visible */
  useEffect(() => {
    if (!mounted) return;

    const handleReposition = () => updatePosition();
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [mounted, updatePosition]);

  /* Clean up timeouts on unmount */
  useEffect(() => {
    return () => {
      if (showTimeout.current != null) clearTimeout(showTimeout.current);
      if (hideTimeout.current != null) clearTimeout(hideTimeout.current);
    };
  }, []);

  function handleEnter() {
    if (disabled) return;
    if (hideTimeout.current != null) clearTimeout(hideTimeout.current);
    showTimeout.current = setTimeout(() => {
      setMounted(true);
    }, delay);
  }

  function handleLeave() {
    if (showTimeout.current != null) clearTimeout(showTimeout.current);
    setVisible(false);
    hideTimeout.current = setTimeout(() => {
      setMounted(false);
    }, 150); /* match CSS exit duration */
  }

  function handleFocus() {
    handleEnter();
  }

  function handleBlur() {
    handleLeave();
  }

  const wrapperClasses = ['tooltip-trigger', className].filter(Boolean).join(' ');

  const tooltipClasses = [
    'tooltip',
    `tooltip--${resolved}`,
    `tooltip--${size}`,
    visible && 'tooltip--visible',
  ]
    .filter(Boolean)
    .join(' ');

  const tooltipStyle: CSSProperties = {
    position: 'fixed',
    top: coords.top,
    left: coords.left,
  };

  return (
    <>
      <span
        ref={triggerRef}
        className={wrapperClasses}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-describedby={mounted ? tooltipId : undefined}
      >
        {children}
      </span>

      {mounted &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            className={tooltipClasses}
            style={tooltipStyle}
          >
            <span className="tooltip__content">{content}</span>
            <span className="tooltip__arrow" />
          </div>,
          document.body,
        )}
    </>
  );
}
