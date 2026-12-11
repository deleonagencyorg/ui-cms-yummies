import { useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import './search_input.css';

type SearchInputSize = 'sm' | 'md' | 'lg';

interface SearchInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  loading?: boolean;
  size?: SearchInputSize;
  className?: string;
}

function SearchIcon() {
  return (
    <svg
      className="search-input__search-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function Spinner() {
  return <span className="search-input__spinner" aria-hidden="true" role="presentation" />;
}

export function SearchInput({
  value = '',
  onChange,
  onSearch,
  placeholder: propPlaceholder,
  debounceMs = 300,
  loading = false,
  size = 'md',
  className = '',
}: SearchInputProps) {
  const { t } = useTranslation();
  const placeholder = propPlaceholder ?? t('search.placeholder');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onSearchRef = useRef(onSearch);
  useLayoutEffect(() => {
    onSearchRef.current = onSearch;
  });

  // Opening a page is not a search: it would send the visitor back to page 1.
  const searchedRef = useRef(value);

  useEffect(() => {
    if (value === searchedRef.current) return;
    timerRef.current = setTimeout(() => {
      searchedRef.current = value;
      onSearchRef.current?.(value);
    }, debounceMs);

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, [value, debounceMs]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e.target.value);
    },
    [onChange],
  );

  const handleClear = useCallback(() => {
    onChange?.('');
    onSearch?.('');
    inputRef.current?.focus();
  }, [onChange, onSearch]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onChange?.('');
        onSearch?.('');
        inputRef.current?.focus();
      }
    },
    [onChange, onSearch],
  );

  const wrapperClasses = [
    'search-input',
    `search-input--${size}`,
    loading && 'search-input--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const hasValue = value.length > 0;

  return (
    <div className={wrapperClasses} role="search" aria-label={t('search.ariaLabel')}>
      <div className="search-input__wrapper">
        <span className="search-input__icon-left" aria-hidden="true">
          {loading ? <Spinner /> : <SearchIcon />}
        </span>
        <input
          ref={inputRef}
          className="search-input__field"
          type="text"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={t('search.ariaLabel')}
        />
        {hasValue && (
          <button
            type="button"
            className="search-input__clear"
            onClick={handleClear}
            aria-label={t('search.clear')}
          >
            <ClearIcon />
          </button>
        )}
      </div>
    </div>
  );
}

export type { SearchInputProps, SearchInputSize };
