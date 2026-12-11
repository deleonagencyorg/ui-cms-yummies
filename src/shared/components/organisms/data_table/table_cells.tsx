import type { ReactNode } from 'react';

/** Main text with a smaller line under it, such as a name and its code. */
export function NameCell({ title, detail }: { title: ReactNode; detail?: ReactNode }) {
  return (
    <span className="cell-name">
      <span className="cell-name__title">{title}</span>
      {detail && <span className="cell-name__detail">{detail}</span>}
    </span>
  );
}

/** The "…" trigger of a row's action menu. Goes inside a Dropdown trigger. */
export function RowMenuIcon({ label }: { label: string }) {
  return (
    <span className="cell-menu" role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="5" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="12" cy="19" r="1" />
      </svg>
    </span>
  );
}
