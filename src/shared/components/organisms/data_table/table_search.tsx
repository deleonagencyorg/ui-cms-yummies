import { useState } from 'react';
import { SearchInput } from '@/shared/components/molecules/search_input';

interface TableSearchProps {
  /** The search in effect, usually from the URL. */
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

/** Search box for a table toolbar: types freely, and follows outside changes. */
export function TableSearch({ value, onSearch, placeholder, debounceMs = 500 }: TableSearchProps) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);

  // "Clear filters" or the back button changed the search from outside. While
  // typing, `value` catches up with the text and there is nothing to copy.
  if (value !== applied) {
    setApplied(value);
    if (value !== text.trim()) setText(value);
  }

  return (
    <SearchInput
      className="data-table__search"
      value={text}
      onChange={setText}
      onSearch={(next) => onSearch(next.trim())}
      placeholder={placeholder}
      debounceMs={debounceMs}
    />
  );
}
