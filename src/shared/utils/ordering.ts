/**
 * Saved orders outlive the things they order: a permission, a feature flag or a
 * release can add or remove entries at any time. These helpers never drop an
 * entry that is missing today, so it returns to its place when it comes back.
 */

/** The saved order plus any new key, placed right after its default neighbour. */
export function mergeOrder(saved: string[], defaults: string[]): string[] {
  const merged = [...saved];
  defaults.forEach((key, i) => {
    if (merged.includes(key)) return;
    merged.splice(i === 0 ? 0 : merged.indexOf(defaults[i - 1]) + 1, 0, key);
  });
  return merged;
}

/** `items` in the saved order. */
export function sortBySaved<T>(items: T[], keyOf: (item: T) => string, saved: string[]): T[] {
  if (saved.length === 0) return items;
  const order = mergeOrder(saved, items.map(keyOf));
  return [...items].sort((a, b) => order.indexOf(keyOf(a)) - order.indexOf(keyOf(b)));
}

/** Writes a new order of some keys into the slots those keys already hold. */
export function replaceOrder(saved: string[], defaults: string[], next: string[]): string[] {
  const queue = [...next];
  return mergeOrder(saved, defaults).map((key) => (next.includes(key) ? queue.shift()! : key));
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}
