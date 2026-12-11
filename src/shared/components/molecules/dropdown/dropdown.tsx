import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
  type ReactNode,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import './dropdown.css';

/* ── DropdownDivider ── */

export function DropdownDivider() {
  return <li className="dropdown__divider" role="separator" />;
}

/* ── DropdownItem ── */

interface DropdownItemProps {
  onClick?: () => void;
  icon?: ReactNode;
  avatar?: string;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}

export function DropdownItem({
  onClick,
  icon,
  avatar,
  disabled = false,
  danger = false,
  children,
}: DropdownItemProps) {
  const classes = [
    'dropdown__item',
    disabled && 'dropdown__item--disabled',
    danger && 'dropdown__item--danger',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li role="none">
      <button
        className={classes}
        role="menuitem"
        tabIndex={-1}
        disabled={disabled}
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
      >
        {icon && (
          <span className="dropdown__item-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {avatar && (
          <img
            className="dropdown__item-avatar"
            src={avatar}
            alt=""
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    </li>
  );
}

/* ── Dropdown ── */

interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  upward?: boolean;
  className?: string;
}

interface MenuPosition {
  top: number;
  left: number;
  /** Opens above the trigger (asked for, or there is more room there). */
  up: boolean;
  /** The menu scrolls inside itself instead of running off the screen. */
  maxHeight: number;
}

/** Below this much room under the trigger, a taller space above wins. */
const MIN_ROOM_BELOW = 240;
const VIEWPORT_MARGIN = 8;

export function Dropdown({
  trigger,
  children,
  align = 'left',
  upward = false,
  className = '',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [position, setPosition] = useState<MenuPosition>({ top: 0, left: 0, up: upward, maxHeight: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const getMenuItems = useCallback((): HTMLButtonElement[] => {
    if (!menuRef.current) return [];
    return Array.from(
      menuRef.current.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not([disabled])'
      )
    );
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
    triggerRef.current?.focus();
  }, []);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 4 - VIEWPORT_MARGIN;
    const above = rect.top - 4 - VIEWPORT_MARGIN;
    const up = upward || (below < MIN_ROOM_BELOW && above > below);
    setPosition({
      top: up ? rect.top : rect.bottom + 4,
      left: align === 'right' ? rect.right : rect.left,
      up,
      maxHeight: Math.max(120, up ? above : below),
    });
  }, [align, upward]);

  const open = useCallback(() => {
    updatePosition();
    setIsOpen(true);
    // A menu with a search box starts there; arrow down moves to the items.
    const field = menuRef.current?.querySelector<HTMLElement>('[data-dropdown-autofocus]');
    if (field) {
      setFocusedIndex(-1);
      requestAnimationFrame(() => field.focus());
    } else {
      setFocusedIndex(0);
    }
  }, [updatePosition]);

  /* Click outside detection — check both trigger and portal menu */
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
      setFocusedIndex(-1);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  /* Close on scroll or resize so menu doesn't drift */
  useEffect(() => {
    if (!isOpen) return;

    const handleDismiss = (event: Event) => {
      // Scrolling the menu's own list must not close it.
      if (event.type === 'scroll' && menuRef.current?.contains(event.target as Node)) return;
      setIsOpen(false);
      setFocusedIndex(-1);
    };

    window.addEventListener('resize', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    return () => {
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
    };
  }, [isOpen]);

  /* Focus the current item when focusedIndex changes */
  useEffect(() => {
    if (!isOpen || focusedIndex < 0) return;
    const items = getMenuItems();
    items[focusedIndex]?.focus();
  }, [isOpen, focusedIndex, getMenuItems]);

  const handleTriggerClick = () => {
    if (isOpen) {
      close();
    } else {
      open();
    }
  };

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!isOpen) {
          open();
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!isOpen) {
          open();
        }
        break;
      case 'Escape':
        if (isOpen) {
          e.preventDefault();
          close();
        }
        break;
    }
  };

  const handleMenuKeyDown = (e: KeyboardEvent) => {
    const items = getMenuItems();
    const count = items.length;

    // In a search box, keys type text; only these leave it.
    if ((e.target as HTMLElement).tagName === 'INPUT') {
      if (e.key === 'ArrowDown' && count > 0) {
        e.preventDefault();
        setFocusedIndex(0);
        items[0]?.focus();
      } else if (e.key === 'Enter' && count > 0) {
        e.preventDefault();
        items[0].click();
        close();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'Tab') {
        close();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        const next = focusedIndex < count - 1 ? focusedIndex + 1 : 0;
        setFocusedIndex(next);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const field = menuRef.current?.querySelector<HTMLElement>('[data-dropdown-autofocus]');
        if (focusedIndex === 0 && field) {
          setFocusedIndex(-1);
          field.focus();
          break;
        }
        const prev = focusedIndex > 0 ? focusedIndex - 1 : count - 1;
        setFocusedIndex(prev);
        break;
      }
      case 'Home': {
        e.preventDefault();
        setFocusedIndex(0);
        break;
      }
      case 'End': {
        e.preventDefault();
        setFocusedIndex(count - 1);
        break;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        items[focusedIndex]?.click();
        close();
        break;
      }
      case 'Escape': {
        e.preventDefault();
        close();
        break;
      }
      case 'Tab': {
        close();
        break;
      }
    }
  };

  const containerClasses = ['dropdown', className].filter(Boolean).join(' ');

  const menuClasses = [
    'dropdown__menu',
    isOpen && 'dropdown__menu--open',
    `dropdown__menu--${align}`,
  ]
    .filter(Boolean)
    .join(' ');

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    ...(position.up
      ? { bottom: window.innerHeight - position.top + 4 }
      : { top: position.top }),
    maxHeight: position.maxHeight || undefined,
    overflowY: 'auto',
    left: align === 'right' ? undefined : position.left,
    right: align === 'right' ? window.innerWidth - position.left : undefined,
  };

  return (
    <div className={containerClasses} ref={containerRef}>
      <button
        ref={triggerRef}
        className="dropdown__trigger"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        type="button"
      >
        {trigger}
      </button>

      {createPortal(
        <ul
          ref={menuRef}
          id={menuId}
          className={menuClasses}
          role="menu"
          aria-hidden={!isOpen}
          onKeyDown={handleMenuKeyDown}
          onClick={(e) => {
            // Enter and Space already close it; a mouse choice must too.
            if ((e.target as HTMLElement).closest('[role="menuitem"]')) close();
          }}
          style={menuStyle}
        >
          {children}
        </ul>,
        document.body,
      )}
    </div>
  );
}
