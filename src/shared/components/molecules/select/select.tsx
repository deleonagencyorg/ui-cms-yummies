import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
  type ReactNode,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './select.css';

/* ── Types ── */

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectBaseProps {
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}

interface SingleSelectProps extends SelectBaseProps {
  multiple?: false;
  value?: string;
  onChange?: (value: string) => void;
}

interface MultiSelectProps extends SelectBaseProps {
  multiple: true;
  value?: string[];
  onChange?: (value: string[]) => void;
}

type SelectProps = SingleSelectProps | MultiSelectProps;

/* ── SVG Icons ── */

function ChevronIcon({ open }: { open: boolean }) {
  const classes = ['select__chevron', open && 'select__chevron--open']
    .filter(Boolean)
    .join(' ');
  return (
    <span className={classes} aria-hidden="true">
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 6L8 10L12 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function CheckIcon() {
  return (
    <span className="select__option-check" aria-hidden="true">
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 7L6 10L11 4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ── Chip (multi-select tag) ── */

function Chip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: (e: MouseEvent) => void;
}) {
  const { t } = useTranslation();
  return (
    <span className="select__chip">
      <span>{label}</span>
      {/* A button cannot hold another one. The keyboard removes it from the list. */}
      <span className="select__chip-remove" onClick={onRemove} title={t('select.removeItem', { label })} aria-hidden="true">
        &times;
      </span>
    </span>
  );
}

/* ── Select Component ── */

export function Select(props: SelectProps) {
  const { t } = useTranslation();
  const {
    options,
    placeholder: propPlaceholder,
    label,
    error,
    size = 'md',
    disabled = false,
    className = '',
    multiple,
  } = props;

  const placeholder = propPlaceholder ?? t('select.placeholder');

  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [typeAhead, setTypeAhead] = useState('');
  const [listboxPos, setListboxPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({
    top: 0,
    left: 0,
    width: 0,
    maxHeight: 240,
  });
  const typeAheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const labelId = `${baseId}-label`;

  const isMulti = multiple === true;

  const selectedValues: string[] = isMulti
    ? ((props as MultiSelectProps).value ?? [])
    : (props as SingleSelectProps).value
      ? [(props as SingleSelectProps).value!]
      : [];

  const getEnabledOptions = useCallback(() => {
    return options.filter((o) => !o.disabled);
  }, [options]);

  const close = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
  }, []);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const GAP = 4;
    const MAX_HEIGHT = 240;
    // Full content height of the listbox (it's always rendered in the portal),
    // clamped to the design max-height.
    const contentHeight = Math.min(
      listboxRef.current?.scrollHeight || MAX_HEIGHT,
      MAX_HEIGHT,
    );
    const spaceBelow = window.innerHeight - rect.bottom - GAP;
    const spaceAbove = rect.top - GAP;
    // Prefer opening downward; flip up only when it doesn't fit below and there
    // is more room above.
    const openUp = spaceBelow < contentHeight && spaceAbove > spaceBelow;
    const available = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(0, Math.min(MAX_HEIGHT, available));
    const top = openUp
      ? rect.top - GAP - Math.min(contentHeight, maxHeight)
      : rect.bottom + GAP;
    setListboxPos({ top, left: rect.left, width: rect.width, maxHeight });
  }, []);

  /* Click outside — check both container and portal listbox */
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        listboxRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, close]);

  /* Reposition on scroll, close on resize */
  useEffect(() => {
    if (!isOpen) return;
    const handleResize = () => close();
    const handleScroll = (e: Event) => {
      // Ignore scrolls inside the listbox itself
      if (listboxRef.current?.contains(e.target as Node)) return;
      updatePosition();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen, close, updatePosition]);

  /* Scroll focused option into view */
  useEffect(() => {
    if (!isOpen || focusedIndex < 0) return;
    const listbox = listboxRef.current;
    if (!listbox) return;
    const item = listbox.children[focusedIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, focusedIndex]);

  const handleSelect = (optionValue: string) => {
    if (isMulti) {
      const multiProps = props as MultiSelectProps;
      const current = multiProps.value ?? [];
      const next = current.includes(optionValue)
        ? current.filter((v) => v !== optionValue)
        : [...current, optionValue];
      multiProps.onChange?.(next);
    } else {
      const singleProps = props as SingleSelectProps;
      singleProps.onChange?.(optionValue);
      close();
      triggerRef.current?.focus();
    }
  };

  const handleRemoveChip = (e: MouseEvent, val: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (isMulti) {
      const multiProps = props as MultiSelectProps;
      const current = multiProps.value ?? [];
      multiProps.onChange?.(current.filter((v) => v !== val));
    }
  };

  const handleTriggerClick = () => {
    if (disabled) return;
    if (isOpen) {
      close();
    } else {
      updatePosition();
      setIsOpen(true);
      setFocusedIndex(0);
    }
  };

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    if (disabled) return;

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        if (!isOpen) {
          updatePosition();
          setIsOpen(true);
          setFocusedIndex(0);
        } else {
          setFocusedIndex((prev) =>
            prev < options.length - 1 ? prev + 1 : 0
          );
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (!isOpen) {
          updatePosition();
          setIsOpen(true);
          setFocusedIndex(options.length - 1);
        } else {
          setFocusedIndex((prev) =>
            prev > 0 ? prev - 1 : options.length - 1
          );
        }
        break;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        if (!isOpen) {
          updatePosition();
          setIsOpen(true);
          setFocusedIndex(0);
        } else if (focusedIndex >= 0 && !options[focusedIndex]?.disabled) {
          handleSelect(options[focusedIndex].value);
        }
        break;
      }
      case 'Escape': {
        if (isOpen) {
          e.preventDefault();
          close();
          triggerRef.current?.focus();
        }
        break;
      }
      case 'Home': {
        if (isOpen) {
          e.preventDefault();
          const firstEnabled = options.findIndex((o) => !o.disabled);
          if (firstEnabled >= 0) setFocusedIndex(firstEnabled);
        }
        break;
      }
      case 'End': {
        if (isOpen) {
          e.preventDefault();
          const lastEnabled = options.length - 1 - [...options].reverse().findIndex((o) => !o.disabled);
          if (lastEnabled >= 0 && lastEnabled < options.length) setFocusedIndex(lastEnabled);
        }
        break;
      }
      default: {
        /* Type-ahead search */
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          const newSearch = typeAhead + e.key.toLowerCase();
          setTypeAhead(newSearch);

          if (typeAheadTimerRef.current) {
            clearTimeout(typeAheadTimerRef.current);
          }
          typeAheadTimerRef.current = setTimeout(() => {
            setTypeAhead('');
          }, 500);

          const enabledOptions = getEnabledOptions();
          const match = enabledOptions.find((o) =>
            o.label.toLowerCase().startsWith(newSearch)
          );
          if (match) {
            const idx = options.indexOf(match);
            setFocusedIndex(idx);
            if (!isOpen) {
              updatePosition();
              setIsOpen(true);
            }
          }
        }
      }
    }
  };

  const getDisplayValue = (): ReactNode => {
    if (isMulti) {
      const multiVals = (props as MultiSelectProps).value ?? [];
      if (multiVals.length === 0) {
        return <span className="select__placeholder">{placeholder}</span>;
      }
      return multiVals.map((v) => {
        const opt = options.find((o) => o.value === v);
        return (
          <Chip
            key={v}
            label={opt?.label ?? v}
            onRemove={(e) => handleRemoveChip(e, v)}
          />
        );
      });
    }

    const singleVal = (props as SingleSelectProps).value;
    if (!singleVal) {
      return <span className="select__placeholder">{placeholder}</span>;
    }
    const opt = options.find((o) => o.value === singleVal);
    return <span className="select__single-value">{opt?.label ?? singleVal}</span>;
  };

  const activedescendant =
    isOpen && focusedIndex >= 0
      ? `${baseId}-option-${focusedIndex}`
      : undefined;

  const containerClasses = ['select', className].filter(Boolean).join(' ');

  const triggerClasses = [
    'select__trigger',
    `select__trigger--${size}`,
    isOpen && 'select__trigger--open',
    error && 'select__trigger--error',
    disabled && 'select__trigger--disabled',
  ]
    .filter(Boolean)
    .join(' ');

  const listboxClasses = [
    'select__listbox',
    isOpen && 'select__listbox--open',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={containerClasses} ref={containerRef}>
      {label && (
        <label id={labelId} className="select__label">
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        className={triggerClasses}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={activedescendant}
        aria-labelledby={label ? labelId : undefined}
        aria-invalid={error ? true : undefined}
        aria-disabled={disabled}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="select__trigger-content">{getDisplayValue()}</span>
        <ChevronIcon open={isOpen} />
      </button>

      {createPortal(
        <ul
          ref={listboxRef}
          id={listboxId}
          className={listboxClasses}
          role="listbox"
          aria-multiselectable={isMulti || undefined}
          aria-labelledby={label ? labelId : undefined}
          aria-hidden={!isOpen}
          tabIndex={-1}
          style={{
            position: 'fixed',
            top: listboxPos.top,
            left: listboxPos.left,
            width: listboxPos.width,
            maxHeight: listboxPos.maxHeight,
          }}
        >
          {options.map((option, index) => {
            const isSelected = selectedValues.includes(option.value);
            const isFocused = focusedIndex === index;

            const optionClasses = [
              'select__option',
              isSelected && 'select__option--selected',
              isFocused && 'select__option--focused',
              option.disabled && 'select__option--disabled',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <li
                key={option.value}
                id={`${baseId}-option-${index}`}
                className={optionClasses}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onClick={() => {
                  if (!option.disabled) {
                    handleSelect(option.value);
                  }
                }}
                onMouseEnter={() => setFocusedIndex(index)}
              >
                {isMulti && isSelected && <CheckIcon />}
                {isMulti && !isSelected && (
                  <span
                    className="select__option-check"
                    style={{ visibility: 'hidden' }}
                    aria-hidden="true"
                  >
                    <svg width="14" height="14" />
                  </span>
                )}
                {option.label}
              </li>
            );
          })}
        </ul>,
        document.body,
      )}

      {error && (
        <span className="select__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
