import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  useId,
  type ReactNode,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './smart_select.css';

/* ── Types ── */

export interface SmartSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface LoadOptionsResult {
  options: SmartSelectOption[];
  hasMore: boolean;
}

interface SmartSelectBaseProps {
  /** Static options for sync mode. Omit and provide `loadOptions` for async. */
  options?: SmartSelectOption[];
  /** Async loader. Receives search term + page number. Overrides `options`. */
  loadOptions?: (search: string, page: number) => Promise<LoadOptionsResult>;
  /** Show search input. Always true when `loadOptions` is provided. */
  searchable?: boolean;
  placeholder?: string;
  label?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  debounceMs?: number;
  className?: string;
}

interface SingleSmartSelectProps extends SmartSelectBaseProps {
  multiple?: false;
  value?: string;
  /** For async mode: display label for the initial value */
  initialLabel?: string;
  onChange?: (value: string, option?: SmartSelectOption) => void;
}

interface MultiSmartSelectProps extends SmartSelectBaseProps {
  multiple: true;
  value?: string[];
  /** For async mode: initial label map for selected values */
  initialLabels?: Map<string, string>;
  onChange?: (value: string[], options?: SmartSelectOption[]) => void;
}

export type SmartSelectProps = SingleSmartSelectProps | MultiSmartSelectProps;

type Placement = 'below' | 'above';

interface DropdownPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: Placement;
}

/* ── SVG Icons ── */

function ChevronSvg({ open }: { open: boolean }) {
  const classes = ['ss__chevron', open && 'ss__chevron--open'].filter(Boolean).join(' ');
  return (
    <span className={classes} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function CheckSvg() {
  return (
    <span className="ss__option-check" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M3 7L6 10L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function SearchSvg() {
  return (
    <svg className="ss__search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

/* ── Chip (multi-select tag) ── */

function Chip({ label, onRemove }: { label: string; onRemove: (e: MouseEvent) => void }) {
  const { t } = useTranslation();
  return (
    <span className="ss__chip">
      <span>{label}</span>
      {/* A button cannot hold another one. The keyboard removes it from the list. */}
      <span className="ss__chip-remove" onClick={onRemove} title={t('select.removeItem', { label })} aria-hidden="true">
        &times;
      </span>
    </span>
  );
}

/* ── Positioning helper ── */

const DROPDOWN_GAP = 4;
const VIEWPORT_PADDING = 8;
const PREFERRED_MAX_HEIGHT = 300;

function calcPosition(triggerRect: DOMRect): DropdownPosition {
  const spaceBelow = window.innerHeight - triggerRect.bottom - VIEWPORT_PADDING;
  const spaceAbove = triggerRect.top - VIEWPORT_PADDING;

  const base = { left: triggerRect.left, width: triggerRect.width };

  if (spaceBelow >= PREFERRED_MAX_HEIGHT || spaceBelow >= spaceAbove) {
    return {
      ...base,
      top: triggerRect.bottom + DROPDOWN_GAP,
      maxHeight: Math.max(120, Math.min(PREFERRED_MAX_HEIGHT, spaceBelow)),
      placement: 'below',
    };
  }

  return {
    ...base,
    bottom: window.innerHeight - triggerRect.top + DROPDOWN_GAP,
    maxHeight: Math.max(120, Math.min(PREFERRED_MAX_HEIGHT, spaceAbove)),
    placement: 'above',
  };
}

/* ── SmartSelect Component ── */

export function SmartSelect(props: SmartSelectProps) {
  const { t } = useTranslation();
  const {
    options: staticOptions,
    loadOptions,
    searchable: searchableProp = false,
    placeholder = t('select.placeholder'),
    label,
    error,
    size = 'md',
    disabled = false,
    debounceMs = 300,
    className = '',
    multiple,
  } = props;

  const isAsync = !!loadOptions;
  const searchable = searchableProp || isAsync;
  const isMulti = multiple === true;

  /* ── State ── */
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [asyncOptions, setAsyncOptions] = useState<SmartSelectOption[]>([]);
  const [asyncPage, setAsyncPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [pos, setPos] = useState<DropdownPosition>({
    left: 0, width: 0, maxHeight: PREFERRED_MAX_HEIGHT, placement: 'below', top: 0,
  });

  /* Label cache for async display values */
  const [labelCache, setLabelCache] = useState<Map<string, string>>(() => {
    if (isMulti) return new Map((props as MultiSmartSelectProps).initialLabels ?? []);
    const sp = props as SingleSmartSelectProps;
    if (sp.value && sp.initialLabel) return new Map([[sp.value, sp.initialLabel]]);
    return new Map();
  });

  /* ── Refs ── */
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLLIElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const baseId = useId();
  const listboxId = `${baseId}-lb`;
  const labelId = `${baseId}-lbl`;

  const selectedValues: string[] = isMulti
    ? ((props as MultiSmartSelectProps).value ?? [])
    : (props as SingleSmartSelectProps).value
      ? [(props as SingleSmartSelectProps).value!]
      : [];

  /* ── Filtered options (sync mode with search) ── */
  const visibleOptions = useMemo(() => {
    if (isAsync) return asyncOptions;
    if (!staticOptions) return [];
    if (!searchable || !search) return staticOptions;
    const lower = search.toLowerCase();
    return staticOptions.filter(
      (o) =>
        o.label.toLowerCase().includes(lower) ||
        (o.description && o.description.toLowerCase().includes(lower)),
    );
  }, [isAsync, staticOptions, asyncOptions, searchable, search]);

  /* ── Async fetching ── */
  const fetchOptions = useCallback(
    async (term: string, pageNum: number, append: boolean) => {
      if (!loadOptions) return;
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const result = await loadOptions(term, pageNum);
        if (controller.signal.aborted) return;
        setAsyncOptions((prev) => (append ? [...prev, ...result.options] : result.options));
        setHasMore(result.hasMore);
        setAsyncPage(pageNum);
      } catch {
        /* silently handle aborted / failed */
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [loadOptions],
  );

  /* ── Position update ── */
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    setPos(calcPosition(triggerRef.current.getBoundingClientRect()));
  }, []);

  /* ── Open / Close ── */
  const openDropdown = useCallback(() => {
    if (disabled) return;
    updatePosition();
    setIsOpen(true);
    setSearch('');
    setFocusedIndex(-1);
    if (isAsync) {
      setAsyncOptions([]);
      fetchOptions('', 1, false);
    }
  }, [disabled, isAsync, fetchOptions, updatePosition]);

  const close = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
    setSearch('');
    if (abortRef.current) abortRef.current.abort();
  }, []);

  /* ── Focus search input when opening ── */
  useEffect(() => {
    if (isOpen && searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [isOpen, searchable]);

  /* ── Click outside ── */
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: globalThis.MouseEvent) => {
      const t = e.target as Node;
      if (containerRef.current?.contains(t) || dropdownRef.current?.contains(t)) return;
      close();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen, close]);

  /* ── Reposition on scroll / close on resize ── */
  useEffect(() => {
    if (!isOpen) return;
    const onResize = () => close();
    const onScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return;
      updatePosition();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [isOpen, close, updatePosition]);

  /* ── Scroll focused option into view ── */
  useEffect(() => {
    if (!isOpen || focusedIndex < 0) return;
    const item = listboxRef.current?.children[focusedIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, focusedIndex]);

  /* ── Infinite scroll sentinel (async) ── */
  useEffect(() => {
    if (!isOpen || !isAsync || !hasMore || loadingMore) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingMore) {
          fetchOptions(search, asyncPage + 1, true);
        }
      },
      { root: listboxRef.current, threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, isAsync, hasMore, loadingMore, search, asyncPage, fetchOptions]);

  /* ── Debounced search (async) ── */
  function handleSearchChange(value: string) {
    setSearch(value);
    if (isAsync) {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        setFocusedIndex(-1);
        fetchOptions(value, 1, false);
      }, debounceMs);
    } else {
      setFocusedIndex(0);
    }
  }

  /* ── Selection ── */
  function handleSelect(option: SmartSelectOption) {
    if (option.disabled) return;
    setLabelCache((prev) => new Map(prev).set(option.value, option.label));

    if (isMulti) {
      const mp = props as MultiSmartSelectProps;
      const cur = mp.value ?? [];
      const next = cur.includes(option.value)
        ? cur.filter((v) => v !== option.value)
        : [...cur, option.value];
      mp.onChange?.(
        next,
        next.map((v) => visibleOptions.find((o) => o.value === v) ?? { value: v, label: labelCache.get(v) ?? v }),
      );
    } else {
      (props as SingleSmartSelectProps).onChange?.(option.value, option);
      close();
      triggerRef.current?.focus();
    }
  }

  function handleRemoveChip(e: MouseEvent, val: string) {
    e.stopPropagation();
    e.preventDefault();
    if (!isMulti) return;
    const mp = props as MultiSmartSelectProps;
    const next = (mp.value ?? []).filter((v) => v !== val);
    mp.onChange?.(next);
  }

  function handleTriggerClick() {
    if (disabled) return;
    if (isOpen) close();
    else openDropdown();
  }

  /* ── Keyboard ── */
  function navigateIndex(delta: number) {
    setFocusedIndex((prev) => {
      const len = visibleOptions.length;
      if (len === 0) return -1;
      let next = prev + delta;
      if (next < 0) next = len - 1;
      if (next >= len) next = 0;
      return next;
    });
  }

  function handleListKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        navigateIndex(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        navigateIndex(-1);
        break;
      case 'Home':
        e.preventDefault();
        setFocusedIndex(visibleOptions.findIndex((o) => !o.disabled));
        break;
      case 'End': {
        e.preventDefault();
        const last = visibleOptions.length - 1 - [...visibleOptions].reverse().findIndex((o) => !o.disabled);
        if (last >= 0 && last < visibleOptions.length) setFocusedIndex(last);
        break;
      }
      case 'Enter': {
        e.preventDefault();
        if (focusedIndex >= 0 && visibleOptions[focusedIndex]) {
          handleSelect(visibleOptions[focusedIndex]);
        }
        break;
      }
      case 'Escape':
        e.preventDefault();
        close();
        triggerRef.current?.focus();
        break;
    }
  }

  function handleTriggerKeyDown(e: KeyboardEvent) {
    if (disabled) return;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!isOpen) openDropdown();
        else navigateIndex(e.key === 'ArrowUp' ? -1 : 1);
        break;
      case 'Escape':
        if (isOpen) { e.preventDefault(); close(); }
        break;
      default:
        /* Type-ahead for non-searchable sync */
        if (!searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          if (!isOpen) openDropdown();
          const match = visibleOptions.findIndex(
            (o) => !o.disabled && o.label.toLowerCase().startsWith(e.key.toLowerCase()),
          );
          if (match >= 0) setFocusedIndex(match);
        }
    }
  }

  /* ── Display value ── */
  const getDisplayValue = (): ReactNode => {
    if (isMulti) {
      const vals = (props as MultiSmartSelectProps).value ?? [];
      if (vals.length === 0) return <span className="ss__placeholder">{placeholder}</span>;
      return vals.map((v) => {
        const lbl = labelCache.get(v) ?? staticOptions?.find((o) => o.value === v)?.label ?? v;
        return <Chip key={v} label={lbl} onRemove={(e) => handleRemoveChip(e, v)} />;
      });
    }
    const val = (props as SingleSmartSelectProps).value;
    if (!val) return <span className="ss__placeholder">{placeholder}</span>;
    const lbl = labelCache.get(val) ?? staticOptions?.find((o) => o.value === val)?.label ?? val;
    return <span className="ss__single-value">{lbl}</span>;
  };

  const activedescendant = isOpen && focusedIndex >= 0 ? `${baseId}-opt-${focusedIndex}` : undefined;

  const containerCls = ['ss', className].filter(Boolean).join(' ');
  const triggerCls = [
    'ss__trigger',
    `ss__trigger--${size}`,
    isOpen && 'ss__trigger--open',
    error && 'ss__trigger--error',
    disabled && 'ss__trigger--disabled',
  ].filter(Boolean).join(' ');
  const dropdownCls = [
    'ss__dropdown',
    isOpen && 'ss__dropdown--open',
    pos.placement === 'above' && 'ss__dropdown--above',
  ].filter(Boolean).join(' ');

  const dropdownStyle: React.CSSProperties = {
    position: 'fixed',
    left: pos.left,
    width: pos.width,
    maxHeight: pos.maxHeight,
    ...(pos.placement === 'below' ? { top: pos.top } : { bottom: pos.bottom }),
  };

  return (
    <div className={containerCls} ref={containerRef}>
      {label && (
        <label id={labelId} className="ss__label">
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        className={triggerCls}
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
        <span className="ss__trigger-content">{getDisplayValue()}</span>
        <ChevronSvg open={isOpen} />
      </button>

      {createPortal(
        <div
          ref={dropdownRef}
          className={dropdownCls}
          aria-hidden={!isOpen}
          style={dropdownStyle}
        >
          {searchable && (
            <div className="ss__search">
              <SearchSvg />
              <input
                ref={searchInputRef}
                type="text"
                className="ss__search-input"
                placeholder={t('select.searchPlaceholder')}
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleListKeyDown}
                aria-label={t('select.searchOptions')}
                tabIndex={isOpen ? 0 : -1}
              />
            </div>
          )}

          <ul
            ref={listboxRef}
            id={listboxId}
            className="ss__listbox"
            role="listbox"
            aria-multiselectable={isMulti || undefined}
            aria-labelledby={label ? labelId : undefined}
          >
            {/* Async loading state */}
            {isAsync && loading && !loadingMore && (
              <li className="ss__status" aria-live="polite">
                <span className="ss__spinner" />
                {t('select.loading')}
              </li>
            )}

            {/* Empty state */}
            {!loading && visibleOptions.length === 0 && (
              <li className="ss__status">{t('select.noResults')}</li>
            )}

            {/* Options */}
            {(!loading || loadingMore) &&
              visibleOptions.map((option, index) => {
                const isSelected = selectedValues.includes(option.value);
                const isFocused = focusedIndex === index;
                const optCls = [
                  'ss__option',
                  isSelected && 'ss__option--selected',
                  isFocused && 'ss__option--focused',
                  option.disabled && 'ss__option--disabled',
                ].filter(Boolean).join(' ');

                return (
                  <li
                    key={option.value}
                    id={`${baseId}-opt-${index}`}
                    className={optCls}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onClick={() => handleSelect(option)}
                    onMouseEnter={() => setFocusedIndex(index)}
                  >
                    <div className="ss__option-row">
                      {isMulti && isSelected && <CheckSvg />}
                      {isMulti && !isSelected && (
                        <span className="ss__option-check" style={{ visibility: 'hidden' }} aria-hidden="true">
                          <svg width="14" height="14" />
                        </span>
                      )}
                      <span className="ss__option-label">{option.label}</span>
                    </div>
                    {option.description && (
                      <span className="ss__option-desc">{option.description}</span>
                    )}
                  </li>
                );
              })}

            {/* Infinite scroll sentinel (async) */}
            {isAsync && hasMore && (
              <li ref={sentinelRef} className="ss__sentinel" aria-hidden="true">
                {loadingMore && (
                  <div className="ss__status">
                    <span className="ss__spinner" />
                    {t('select.loadingMore')}
                  </div>
                )}
              </li>
            )}
          </ul>
        </div>,
        document.body,
      )}

      {error && (
        <span className="ss__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
