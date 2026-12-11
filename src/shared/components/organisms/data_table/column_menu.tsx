import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useAnchoredPopover } from '@/shared/hooks';
import { Button } from '@/shared/components/atoms/button';
import { OPERATORS, normalize } from './client_table';
import type { ClientFilter, FilterOperator, ValueCount } from './client_table';
import type { ColumnFilter, ColumnType, SortDirection } from './types';

/** Excel-style filter over rows that are all in the browser. */
export interface ValuesFilter {
  filter: ClientFilter;
  values: ValueCount[];
  /** Label for a listed value, e.g. a translated status. */
  label: (value: string) => string;
  onChange: (filter: ClientFilter) => void;
}

interface ColumnMenuProps {
  anchor: HTMLElement;
  title: string;
  type?: ColumnType;
  sort?: SortDirection;
  onSort?: (direction: SortDirection | null) => void;
  filter?: ColumnFilter;
  valuesFilter?: ValuesFilter;
  onClear: () => void;
  onClose: (refocus: boolean) => void;
}

const SORT_PATHS: Record<SortDirection, string> = {
  asc: 'M12 19 V5 M6 11 L12 5 L18 11',
  desc: 'M12 5 V19 M6 13 L12 19 L18 13',
};

export function ColumnMenu({
  anchor,
  title,
  type = 'text',
  sort,
  onSort,
  filter,
  valuesFilter,
  onClear,
  onClose,
}: ColumnMenuProps) {
  const { t } = useTranslation();
  const ref = useAnchoredPopover(anchor, onClose);
  const titleId = useId();

  return createPortal(
    <div ref={ref} className="column-menu" role="dialog" aria-labelledby={titleId}>
      <div className="column-menu__title" id={titleId}>{title}</div>

      {onSort && (['asc', 'desc'] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          className="column-menu__sort"
          aria-pressed={sort === direction}
          onClick={() => onSort(sort === direction ? null : direction)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SORT_PATHS[direction]} /></svg>
          {t(`dataTable.sort.${type}.${direction}`)}
        </button>
      ))}

      {onSort && (filter || valuesFilter) && <div className="column-menu__separator" />}
      {filter && <OptionList filter={filter} />}
      {valuesFilter && <ValuesFields key={title} type={type} {...valuesFilter} />}

      <div className="column-menu__footer">
        <Button variant="secondary" size="sm" onClick={onClear}>{t('dataTable.clear')}</Button>
        <Button size="sm" onClick={() => onClose(true)}>{t('dataTable.done')}</Button>
      </div>
    </div>,
    document.body,
  );
}

function OptionList({ filter }: { filter: ColumnFilter }) {
  const { t } = useTranslation();
  const name = useId();
  const options = filter.options.some((o) => o.value === '')
    ? filter.options
    : [{ value: '', label: t('dataTable.all') }, ...filter.options];

  return (
    <div className="column-menu__list" role="radiogroup" aria-label={t('dataTable.filter')}>
      {options.map((option) => (
        <label key={option.value} className="column-menu__option">
          <input
            type="radio"
            name={name}
            checked={filter.value === option.value}
            onChange={() => filter.onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function ValuesFields({
  type,
  filter,
  values,
  label,
  onChange,
}: ValuesFilter & { type: ColumnType }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const opId = useId();
  const inputType = type === 'text' ? 'text' : type;

  const all = values.map((v) => v.value);
  const name = (value: string) => (value === '' ? t('dataTable.empty') : label(value));
  const shown = values.filter((v) => normalize(name(v.value)).includes(normalize(query)));
  const isChecked = (value: string) => !filter.values || filter.values.includes(value);

  const toggle = (value: string) => {
    const current = filter.values ?? all;
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...filter, values: all.every((v) => next.includes(v)) ? null : next });
  };

  return (
    <>
      <label className="column-menu__label" htmlFor={opId}>{t(`dataTable.condition.${type}`)}</label>
      <select
        id={opId}
        className="data-table__native-select"
        value={filter.op}
        onChange={(e) => onChange({ ...filter, op: e.target.value as FilterOperator })}
      >
        {OPERATORS[type].map((op) => (
          <option key={op} value={op}>{t(`dataTable.operators.${op}`)}</option>
        ))}
      </select>
      <input
        className="column-menu__input"
        type={inputType}
        value={filter.a}
        placeholder={t('dataTable.valuePlaceholder')}
        aria-label={t('dataTable.value')}
        onChange={(e) => onChange({ ...filter, a: e.target.value })}
      />
      {filter.op === 'between' && (
        <input
          className="column-menu__input"
          type={inputType}
          value={filter.b}
          placeholder={t('dataTable.andPlaceholder')}
          aria-label={t('dataTable.secondValue')}
          onChange={(e) => onChange({ ...filter, b: e.target.value })}
        />
      )}

      <div className="column-menu__separator" />

      <input
        className="column-menu__input"
        type="search"
        value={query}
        placeholder={t('dataTable.searchValues')}
        aria-label={t('dataTable.searchValues')}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="column-menu__list">
        {!query && (
          <label className="column-menu__option">
            <input
              type="checkbox"
              checked={filter.values === null}
              ref={(el) => {
                if (el) el.indeterminate = !!filter.values && filter.values.length > 0;
              }}
              onChange={() => onChange({ ...filter, values: filter.values === null ? [] : null })}
            />
            <span>{t('dataTable.selectAll')}</span>
          </label>
        )}
        {shown.map(({ value, count }) => (
          <label key={value} className="column-menu__option">
            <input type="checkbox" checked={isChecked(value)} onChange={() => toggle(value)} />
            <span>{name(value)}</span>
            <em>{count}</em>
          </label>
        ))}
        {shown.length === 0 && <p className="column-menu__none">{t('dataTable.noValues')}</p>}
      </div>
    </>
  );
}

