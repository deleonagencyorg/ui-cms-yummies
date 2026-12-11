import { useUserPreference } from '@/shared/hooks';
import { isStringArray, replaceOrder, sortBySaved } from '@/shared/utils/ordering';
import type { Column } from './types';

interface ColumnPrefs {
  order: string[];
  hidden: string[];
}

const DEFAULTS: ColumnPrefs = { order: [], hidden: [] };

function isColumnPrefs(value: unknown): value is ColumnPrefs {
  const prefs = value as ColumnPrefs | null;
  return !!prefs && isStringArray(prefs.order) && isStringArray(prefs.hidden);
}

/** Which columns a table shows and in what order, saved per user and table. */
export function useColumnSettings<T>(tableId: string, columns: Column<T>[]) {
  const [prefs, save] = useUserPreference(`table.${tableId}`, DEFAULTS, isColumnPrefs);

  // The row menu always stays last.
  const fixed = columns.filter((c) => c.key === 'actions');
  const own = columns.filter((c) => c.key !== 'actions');
  const ordered = sortBySaved(own, (c) => c.key, prefs.order);
  const shown = ordered.filter((c) => !prefs.hidden.includes(c.key));
  // Columns can come and go; never leave a table with none.
  const visible = shown.length > 0 ? shown : ordered;

  return {
    visible: [...visible, ...fixed],
    items: ordered.map((c) => ({ key: c.key, label: c.header, visible: visible.includes(c) })),
    customized: prefs.order.length > 0 || prefs.hidden.length > 0,
    reorder: (keys: string[]) =>
      save({ ...prefs, order: replaceOrder(prefs.order, own.map((c) => c.key), keys) }),
    toggle: (key: string) =>
      save({
        ...prefs,
        hidden: prefs.hidden.includes(key)
          ? prefs.hidden.filter((k) => k !== key)
          : [...prefs.hidden, key],
      }),
    reset: () => save(null),
  };
}
