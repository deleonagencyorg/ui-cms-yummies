import { useSearchParams } from 'react-router-dom';

type SortDirection = 'asc' | 'desc';

interface TableStateOptions {
  defaultPageSize?: number;
  /** Keeps two tables on one page apart in the URL. */
  prefix?: string;
}

function positiveInt(raw: string | null, fallback: number): number {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * Search, filters, order and page of a table, kept in the URL so they survive a
 * refresh and can be shared. Anything but a page change goes back to page 1.
 */
export function useTableState({ defaultPageSize = 10, prefix = '' }: TableStateOptions = {}) {
  const [params, setParams] = useSearchParams();
  const name = (key: string) => `${prefix}${key}`;

  function write(updates: Record<string, string>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (value) next.set(name(key), value);
          else next.delete(name(key));
        }
        return next;
      },
      { replace: true },
    );
  }

  const page = positiveInt(params.get(name('page')), 1);
  const pageSize = Math.min(positiveInt(params.get(name('pageSize')), defaultPageSize), 100);
  const sortKey = params.get(name('sort')) ?? undefined;
  const sortDirection: SortDirection | undefined = sortKey
    ? params.get(name('dir')) === 'desc' ? 'desc' : 'asc'
    : undefined;

  const get = (key: string) => params.get(name(key)) ?? '';

  /** Sets filters; an empty string removes one. */
  const set = (updates: Record<string, string>) => {
    if (Object.entries(updates).every(([key, value]) => get(key) === value)) return;
    write({ ...updates, page: '' });
  };

  return {
    page,
    pageSize,
    sortKey,
    sortDirection,
    get,
    set,
    /** Clears the given filters and the order. */
    reset: (keys: string[]) =>
      write({ ...Object.fromEntries(keys.map((key) => [key, ''])), sort: '', dir: '', page: '' }),
    /** Spread on DataTable. */
    tableProps: {
      page,
      pageSize,
      sortKey,
      sortDirection,
      onPageChange: (next: number) => write({ page: next > 1 ? String(next) : '' }),
      onPageSizeChange: (next: number) =>
        write({ pageSize: next === defaultPageSize ? '' : String(next), page: '' }),
      onSort: (key: string, direction: SortDirection | null) =>
        write({ sort: direction ? key : '', dir: direction ?? '', page: '' }),
    },
  };
}
