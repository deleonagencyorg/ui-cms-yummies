import type { ReactNode } from 'react';

export type SortDirection = 'asc' | 'desc';
export type ColumnType = 'text' | 'number' | 'date';

export interface FilterOption {
  value: string;
  label: string;
}

/** A filter the API applies: one option at a time, '' meaning no filter. */
export interface ColumnFilter {
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  width?: string;
  align?: 'left' | 'right';
  /** Wording of the sort and filter options. */
  type?: ColumnType;
  /** Only for columns the API can order by; `key` is passed to `onSort`. */
  sortable?: boolean;
  /** Only for columns the API can filter by. */
  filter?: ColumnFilter;
}

/** A filter that has no column of its own, shown as a chip with the others. */
export interface ActiveFilter {
  key: string;
  label: string;
  onRemove: () => void;
}
