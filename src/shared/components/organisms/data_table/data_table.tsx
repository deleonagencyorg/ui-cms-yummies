import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/components/atoms/button';
import { ColumnMenu } from './column_menu';
import { ColumnSettings } from './column_settings';
import type { ValuesFilter } from './column_menu';
import { TablePager } from './table_pager';
import type { ActiveFilter, Column, SortDirection } from './types';
import { useColumnSettings } from './use_column_settings';
import './data_table.css';

export interface DataTableProps<T> {
  /** Unique in the app: the user's choice of columns is saved under it. Lowercase, digits, `_` and `.`. */
  tableId: string;
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  /** The request failed and there are no rows to show. */
  error?: boolean | string;
  onRetry?: () => void;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  /** Search box and any control that belongs to no column. */
  toolbar?: ReactNode;
  /** Filters set outside the columns, so they are listed and cleared too. */
  activeFilters?: ActiveFilter[];
  /** Shows "Clear filters" while anything is filtered, searched or sorted. */
  onReset?: () => void;
  /** Whether a search is active; it has no chip of its own. */
  searching?: boolean;
  sortKey?: string;
  sortDirection?: SortDirection;
  /** `null` goes back to the default order. */
  onSort?: (key: string, direction: SortDirection | null) => void;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  onRefresh?: () => void;
  className?: string;
  /** Set by ClientDataTable. */
  valuesFilters?: Record<string, ValuesFilter & { active: boolean; summary: string; clear: () => void }>;
}

const ICONS = {
  menu: 'M6 9 L12 15 L18 9',
  asc: 'M12 19 V5 M6 11 L12 5 L18 11',
  desc: 'M12 5 V19 M6 13 L12 19 L18 13',
  filter: 'M4 5 H20 L14 12 V19 L10 17 V12 Z',
  close: 'M6 6 L18 18 M18 6 L6 18',
  columns: 'M5 6 H19 M5 12 H19 M5 18 H19 M9 3.9 V8.1 M15 9.9 V14.1 M8 15.9 V20.1',
  refresh: 'M20 11 A8 8 0 1 0 18 16.5 M20 5 V11 H14',
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function cellValue<T>(row: T, column: Column<T>): ReactNode {
  if (column.render) return column.render(row);
  const value = (row as Record<string, unknown>)[column.key];
  return value === null || value === undefined ? '' : String(value);
}

/** The row menu (key `actions`) stays in view when a wide table scrolls. */
function cellClass<T>(base: string, column: Column<T>): string {
  if (column.key === 'actions') return `${base} ${base}--actions`;
  return column.align === 'right' ? `${base} ${base}--right` : base;
}

export function DataTable<T>({
  tableId,
  columns,
  data,
  keyExtractor,
  loading = false,
  error = false,
  onRetry,
  emptyMessage,
  emptyIcon,
  toolbar,
  activeFilters = [],
  onReset,
  searching = false,
  sortKey,
  sortDirection,
  onSort,
  page = 1,
  pageSize = 10,
  totalItems,
  onPageChange,
  onPageSizeChange,
  onRefresh,
  className = '',
  valuesFilters,
}: DataTableProps<T>) {
  const { t, i18n } = useTranslation();
  const [menu, setMenu] = useState<{ key: string; anchor: HTMLElement } | null>(null);

  const settings = useColumnSettings(tableId, columns);
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(null);
  const configurable = settings.items.length > 1;

  const closeMenu = (refocus: boolean) => {
    if (refocus) menu?.anchor.focus();
    setMenu(null);
  };

  const total = totalItems ?? data.length;
  const firstLoad = loading && data.length === 0;
  const failed = !!error && data.length === 0 && !loading;
  const isEmpty = data.length === 0 && !loading && !failed;

  // Deleting the last row of the last page, or an old link, leaves the page past
  // the end: go to the last one that exists.
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pastEnd = isEmpty && total > 0 && page > lastPage;
  useEffect(() => {
    if (pastEnd) onPageChange?.(lastPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `onPageChange` is new on every render
  }, [pastEnd, lastPage]);

  const chips: ActiveFilter[] = [...activeFilters];
  for (const column of columns) {
    if (column.filter?.value) {
      const { value, options, onChange } = column.filter;
      const label = options.find((o) => o.value === value)?.label ?? value;
      chips.push({ key: column.key, label: `${column.header}: ${label}`, onRemove: () => onChange('') });
    }
    const values = valuesFilters?.[column.key];
    if (values?.active) {
      chips.push({ key: column.key, label: `${column.header}: ${values.summary}`, onRemove: values.clear });
    }
  }
  const narrowed = chips.length > 0 || searching;
  const canReset = onReset && (narrowed || !!sortKey);
  const showBar = toolbar || configurable || onRefresh || narrowed || canReset || onPageChange;

  const menuColumn = menu ? columns.find((c) => c.key === menu.key) : undefined;

  return (
    <div className={['data-table', className].filter(Boolean).join(' ')}>
      {showBar && (
        <div className="data-table__bar">
          {toolbar}
          {!firstLoad && !failed && (
            <span className="data-table__count" role="status">
              {t('dataTable.results', { count: total, formatted: total.toLocaleString(i18n.language) })}
            </span>
          )}
          {chips.map((chip) => (
            <span key={chip.key} className="data-table__chip">
              {chip.label}
              <button
                type="button"
                aria-label={t('dataTable.removeFilter', { name: chip.label })}
                onClick={chip.onRemove}
              >
                <Icon name="close" />
              </button>
            </span>
          ))}
          {(canReset || configurable || onRefresh) && (
            <div className="data-table__bar-end">
              {canReset && (
                <Button variant="ghost" size="sm" onClick={onReset}>{t('dataTable.clearFilters')}</Button>
              )}
              {configurable && (
                <Button
                  variant="secondary"
                  iconOnly
                  iconLeft={<span className="data-table__icon"><Icon name="columns" /></span>}
                  aria-label={t('dataTable.configureColumns')}
                  title={t('dataTable.configureColumns')}
                  aria-haspopup="dialog"
                  aria-expanded={!!settingsAnchor}
                  onClick={(e) => {
                    const anchor = e.currentTarget;
                    setSettingsAnchor((open) => (open ? null : anchor));
                  }}
                />
              )}
              {onRefresh && (
                <Button
                  variant="secondary"
                  iconOnly
                  iconLeft={<span className="data-table__icon"><Icon name="refresh" /></span>}
                  aria-label={t('dataTable.refreshData')}
                  onClick={onRefresh}
                />
              )}
            </div>
          )}
        </div>
      )}

      <div className="data-table__wrap">
        <table className="data-table__table" aria-busy={loading} aria-label={t('dataTable.ariaLabel')}>
          <thead>
            <tr>
              {settings.visible.map((column) => {
                const sortable = !!column.sortable && !!onSort;
                const sorted = sortable && sortKey === column.key ? sortDirection : undefined;
                const filtered = !!column.filter?.value || !!valuesFilters?.[column.key]?.active;
                const hasMenu = sortable || column.filter || valuesFilters?.[column.key];
                return (
                  <th
                    key={column.key}
                    scope="col"
                    className={cellClass('data-table__th', column)}
                    style={column.width ? { width: column.width } : undefined}
                    aria-sort={sortable ? (sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                  >
                    {hasMenu ? (
                      <button
                        type="button"
                        className={`data-table__th-btn${sorted || filtered ? ' data-table__th-btn--on' : ''}`}
                        aria-haspopup="dialog"
                        aria-expanded={menu?.key === column.key}
                        onClick={(e) => {
                          const anchor = e.currentTarget;
                          setMenu((m) => (m?.key === column.key ? null : { key: column.key, anchor }));
                        }}
                      >
                        {column.header}
                        {sorted && <Icon name={sorted} />}
                        {filtered && <Icon name="filter" />}
                        {!sorted && !filtered && <Icon name="menu" />}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {firstLoad &&
              Array.from({ length: Math.min(pageSize, 10) }, (_, i) => (
                <tr key={i} className="data-table__row" aria-hidden="true">
                  {settings.visible.map((column) => (
                    <td key={column.key} className="data-table__td">
                      <span className="data-table__skeleton" />
                    </td>
                  ))}
                </tr>
              ))}
            {failed && (
              <tr>
                <td className="data-table__empty" colSpan={settings.visible.length}>
                  <span className="data-table__error" role="alert">
                    {typeof error === 'string' ? error : t('dataTable.loadError')}
                  </span>
                  {onRetry && (
                    <Button variant="secondary" size="sm" onClick={onRetry}>{t('dataTable.retry')}</Button>
                  )}
                </td>
              </tr>
            )}
            {isEmpty && (
              <tr>
                <td className="data-table__empty" colSpan={settings.visible.length}>
                  {emptyIcon && <span className="data-table__empty-icon" aria-hidden="true">{emptyIcon}</span>}
                  {narrowed ? t('dataTable.noMatches') : (emptyMessage ?? t('dataTable.noData'))}
                </td>
              </tr>
            )}
            {data.map((row) => (
              <tr key={keyExtractor(row)} className="data-table__row">
                {settings.visible.map((column) => (
                  <td
                    key={column.key}
                    className={cellClass('data-table__td', column)}
                  >
                    {cellValue(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {onPageChange && !failed && (
        <TablePager
          page={page}
          pageSize={pageSize}
          total={total}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}

      {settingsAnchor && (
        <ColumnSettings
          anchor={settingsAnchor}
          items={settings.items}
          onReorder={settings.reorder}
          onToggle={settings.toggle}
          onReset={settings.customized ? settings.reset : undefined}
          onClose={(refocus) => {
            if (refocus) settingsAnchor.focus();
            setSettingsAnchor(null);
          }}
        />
      )}

      {menu && menuColumn && (
        <ColumnMenu
          key={menu.key}
          anchor={menu.anchor}
          title={menuColumn.header}
          type={menuColumn.type}
          sort={sortKey === menuColumn.key ? sortDirection : undefined}
          onSort={menuColumn.sortable && onSort ? (d) => onSort(menuColumn.key, d) : undefined}
          filter={menuColumn.filter}
          valuesFilter={valuesFilters?.[menuColumn.key]}
          onClear={() => {
            menuColumn.filter?.onChange('');
            valuesFilters?.[menuColumn.key]?.clear();
            if (sortKey === menuColumn.key) onSort?.(menuColumn.key, null);
            closeMenu(true);
          }}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
