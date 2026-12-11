import { useId } from 'react';
import { useTranslation } from 'react-i18next';

const PAGE_SIZES = [10, 25, 50, 100];

/** 1 … 4 5 6 … 20, with 0 standing for a gap. */
function pageNumbers(page: number, count: number): number[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const from = Math.max(2, Math.min(page - 1, count - 3));
  const to = Math.min(count - 1, Math.max(page + 1, 4));
  const numbers = [1];
  if (from > 2) numbers.push(0);
  for (let n = from; n <= to; n++) numbers.push(n);
  if (to < count - 1) numbers.push(0);
  numbers.push(count);
  return numbers;
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

interface TablePagerProps {
  page: number;
  pageSize: number;
  total: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export function TablePager({
  page,
  pageSize,
  total,
  disabled = false,
  onPageChange,
  onPageSizeChange,
}: TablePagerProps) {
  const { t, i18n } = useTranslation();
  const sizeId = useId();
  const format = (n: number) => n.toLocaleString(i18n.language);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : Math.min((page - 1) * pageSize + 1, total);
  const to = Math.min(page * pageSize, total);
  const sizes = [...new Set([...PAGE_SIZES, pageSize])].sort((a, b) => a - b);

  return (
    <nav className="data-table__pager" aria-label={t('dataTable.tablePagination')}>
      {onPageSizeChange && (
        <div className="data-table__page-size">
          <label htmlFor={sizeId}>{t('dataTable.rowsPerPage')}</label>
          <select
            id={sizeId}
            className="data-table__native-select"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {sizes.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>
      )}
      <span className="data-table__range">
        {t('dataTable.range', { from: format(from), to: format(to), total: format(total) })}
      </span>
      <div className="data-table__pages">
        <button
          type="button"
          className="data-table__page"
          disabled={disabled || page <= 1}
          aria-label={t('dataTable.previousPage')}
          onClick={() => onPageChange(Math.min(page - 1, pageCount))}
        >
          <Chevron d="M15 6 L9 12 L15 18" />
        </button>
        {pageNumbers(page, pageCount).map((n, i) =>
          n === 0 ? (
            <span key={`gap-${i}`} className="data-table__page-gap" aria-hidden="true">…</span>
          ) : (
            <button
              key={n}
              type="button"
              className="data-table__page"
              disabled={disabled}
              aria-label={t('dataTable.goToPage', { page: n })}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => n !== page && onPageChange(n)}
            >
              {format(n)}
            </button>
          ),
        )}
        <button
          type="button"
          className="data-table__page"
          disabled={disabled || page >= pageCount}
          aria-label={t('dataTable.nextPage')}
          onClick={() => onPageChange(page + 1)}
        >
          <Chevron d="M9 6 L15 12 L9 18" />
        </button>
      </div>
    </nav>
  );
}
