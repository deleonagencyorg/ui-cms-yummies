import type { ColumnType, SortDirection } from './types';

export type CellValue = string | number | null | undefined;

export type TextOperator = 'contains' | 'notContains' | 'equals' | 'startsWith' | 'endsWith';
export type RangeOperator = 'eq' | 'gt' | 'gte' | 'lt' | 'lte' | 'between';
export type FilterOperator = TextOperator | RangeOperator;

export const OPERATORS: Record<ColumnType, FilterOperator[]> = {
  text: ['contains', 'notContains', 'equals', 'startsWith', 'endsWith'],
  number: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
  date: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
};

/** An Excel-style filter: a condition, a set of allowed values, or both. */
export interface ClientFilter {
  op: FilterOperator;
  a: string;
  b: string;
  /** `null` allows every value. */
  values: string[] | null;
}

export interface ClientColumn<T> {
  key: string;
  type?: ColumnType;
  /** What the column sorts, filters and searches by. Dates are ISO strings. */
  value?: (row: T) => CellValue;
}

export function emptyFilter(type: ColumnType = 'text'): ClientFilter {
  return { op: OPERATORS[type][0], a: '', b: '', values: null };
}

export function isActive(filter: ClientFilter | undefined): boolean {
  return !!filter && (filter.a.trim() !== '' || filter.values !== null);
}

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** A local calendar day for dates, so "equals" matches the day on screen. */
function localDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The text a value is listed under in the column menu; '' when empty. */
export function valueText(value: CellValue, type: ColumnType = 'text'): string {
  if (value === null || value === undefined) return '';
  return type === 'date' ? localDay(String(value)) : String(value).trim();
}

function comparable(value: CellValue, type: ColumnType): string | number | null {
  const text = valueText(value, type);
  if (text === '') return null;
  if (type !== 'number') return text;
  const n = Number(text);
  return Number.isNaN(n) ? null : n;
}

function matchesCondition(value: CellValue, type: ColumnType, filter: ClientFilter): boolean {
  if (filter.a.trim() === '') return true;

  if (type === 'text') {
    const text = normalize(valueText(value));
    const a = normalize(filter.a);
    switch (filter.op) {
      case 'notContains': return !text.includes(a);
      case 'equals': return text === a;
      case 'startsWith': return text.startsWith(a);
      case 'endsWith': return text.endsWith(a);
      default: return text.includes(a);
    }
  }

  const a = comparable(filter.a, type);
  if (a === null) return true;
  const v = comparable(value, type);
  if (v === null) return false;
  switch (filter.op) {
    case 'gt': return v > a;
    case 'gte': return v >= a;
    case 'lt': return v < a;
    case 'lte': return v <= a;
    case 'between': {
      const b = comparable(filter.b, type);
      if (b === null) return v >= a;
      return a <= b ? v >= a && v <= b : v >= b && v <= a;
    }
    default: return v === a;
  }
}

export function filterRows<T>(
  rows: T[],
  columns: ClientColumn<T>[],
  filters: Record<string, ClientFilter>,
  search: string,
): T[] {
  const query = normalize(search);
  const active = columns.filter((c) => c.value && isActive(filters[c.key]));

  return rows.filter((row) => {
    if (query && !columns.some((c) => normalize(valueText(c.value?.(row))).includes(query))) {
      return false;
    }
    return active.every((c) => {
      const filter = filters[c.key];
      const value = c.value?.(row);
      if (filter.values && !filter.values.includes(valueText(value, c.type))) return false;
      return matchesCondition(value, c.type ?? 'text', filter);
    });
  });
}

/** Stable, with empty cells last in both directions. */
export function sortRows<T>(
  rows: T[],
  column: ClientColumn<T> | undefined,
  direction: SortDirection,
): T[] {
  if (!column?.value) return rows;
  const { value, type = 'text' } = column;
  // Dates keep their time here: two rows of one day still have an order.
  const read = (row: T) => {
    const v = value(row);
    if (type !== 'date') return comparable(v, type);
    const time = v ? new Date(v).getTime() : NaN;
    return Number.isNaN(time) ? null : time;
  };
  const sign = direction === 'desc' ? -1 : 1;

  return [...rows].sort((x, y) => {
    const a = read(x);
    const b = read(y);
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    if (typeof a === 'number' && typeof b === 'number') return (a - b) * sign;
    return String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true }) * sign;
  });
}

export interface ValueCount {
  value: string;
  count: number;
}

export function countValues<T>(rows: T[], column: ClientColumn<T>): ValueCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const text = valueText(column.value?.(row), column.type);
    counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: 'base' }));
}

export function parseFilter(raw: string, type: ColumnType = 'text'): ClientFilter | undefined {
  try {
    const data = JSON.parse(raw) as Partial<ClientFilter> | null;
    if (!data || typeof data !== 'object') return undefined;
    return {
      op: OPERATORS[type].find((op) => op === data.op) ?? OPERATORS[type][0],
      a: typeof data.a === 'string' ? data.a : '',
      b: typeof data.b === 'string' ? data.b : '',
      values: Array.isArray(data.values) ? data.values.map(String) : null,
    };
  } catch {
    return undefined;
  }
}
