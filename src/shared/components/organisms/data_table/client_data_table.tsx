import { useTranslation } from 'react-i18next';
import { useTableState } from '@/shared/hooks';
import { countValues, emptyFilter, filterRows, isActive, parseFilter, sortRows } from './client_table';
import type { CellValue, ClientFilter } from './client_table';
import { DataTable } from './data_table';
import type { DataTableProps } from './data_table';
import { TableSearch } from './table_search';
import type { Column } from './types';

export interface ClientDataTableColumn<T> extends Omit<Column<T>, 'sortable' | 'filter'> {
  /** What the column sorts, filters and searches by. Leave it out for actions. */
  value?: (row: T) => CellValue;
  /** Label of a value in the filter list, e.g. a translated status. */
  valueLabel?: (value: string) => string;
}

interface ClientDataTableProps<T>
  extends Pick<
    DataTableProps<T>,
    'tableId' | 'data' | 'keyExtractor' | 'loading' | 'error' | 'onRetry' | 'emptyMessage' | 'emptyIcon' | 'onRefresh' | 'className' | 'toolbar'
  > {
  columns: ClientDataTableColumn<T>[];
  /** Keeps two tables on one page apart in the URL. */
  prefix?: string;
  searchPlaceholder?: string;
}

/**
 * A table whose rows are all loaded: it searches, sorts, filters and paginates
 * in the browser. Use DataTable when the API returns one page at a time.
 */
export function ClientDataTable<T>({
  columns,
  data,
  prefix,
  searchPlaceholder,
  toolbar,
  ...rest
}: ClientDataTableProps<T>) {
  const { t } = useTranslation();
  const table = useTableState({ prefix });
  const search = table.get('q');

  const filters: Record<string, ClientFilter> = {};
  for (const column of columns) {
    const raw = column.value && table.get(`f.${column.key}`);
    const filter = raw ? parseFilter(raw, column.type) : undefined;
    if (filter) filters[column.key] = filter;
  }

  const matching = filterRows(data, columns, filters, search);
  const sorted = sortRows(
    matching,
    columns.find((c) => c.key === table.sortKey),
    table.sortDirection ?? 'asc',
  );
  // A shorter list can leave the page in the URL past the end.
  const page = Math.min(table.page, Math.max(1, Math.ceil(sorted.length / table.pageSize)));
  const rows = sorted.slice((page - 1) * table.pageSize, page * table.pageSize);

  const summarize = (column: ClientDataTableColumn<T>, filter: ClientFilter) => {
    const parts: string[] = [];
    if (filter.a.trim()) {
      const b = filter.op === 'between' && filter.b.trim() ? ` – ${filter.b.trim()}` : '';
      parts.push(`${t(`dataTable.operators.${filter.op}`).toLowerCase()} ${filter.a.trim()}${b}`);
    }
    if (filter.values) {
      const names = filter.values.map((v) =>
        v === '' ? t('dataTable.empty') : (column.valueLabel?.(v) ?? v),
      );
      parts.push(
        names.length === 0
          ? t('dataTable.none')
          : names.length <= 2
            ? names.join(', ')
            : t('dataTable.valuesCount', { count: names.length }),
      );
    }
    return parts.join(' · ');
  };

  const valuesFilters = Object.fromEntries(
    columns
      .filter((c) => c.value)
      .map((column) => {
        const filter = filters[column.key] ?? emptyFilter(column.type);
        const save = (next: ClientFilter) => {
          const unchanged = !isActive(next) && next.op === emptyFilter(column.type).op;
          table.set({ [`f.${column.key}`]: unchanged ? '' : JSON.stringify(next) });
        };
        return [
          column.key,
          {
            filter,
            values: countValues(data, column),
            label: (value: string) => column.valueLabel?.(value) ?? value,
            onChange: save,
            active: isActive(filter),
            summary: summarize(column, filter),
            clear: () => table.set({ [`f.${column.key}`]: '' }),
          },
        ];
      }),
  );

  return (
    <DataTable
      {...rest}
      {...table.tableProps}
      columns={columns.map((column) => ({ ...column, sortable: !!column.value }))}
      data={rows}
      page={page}
      totalItems={sorted.length}
      valuesFilters={valuesFilters}
      searching={!!search}
      onReset={() => table.reset(['q', ...columns.map((c) => `f.${c.key}`)])}
      toolbar={
        <>
          <TableSearch
            value={search}
            onSearch={(q) => table.set({ q })}
            placeholder={searchPlaceholder ?? t('dataTable.search')}
            debounceMs={150}
          />
          {toolbar}
        </>
      }
    />
  );
}
