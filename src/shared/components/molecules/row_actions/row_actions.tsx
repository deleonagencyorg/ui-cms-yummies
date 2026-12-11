import type { ReactNode } from 'react';
import './row_actions.css';

export interface RowAction {
  /** Names the button, and is its tooltip. */
  label: string;
  icon: ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  hidden?: boolean;
}

/** The buttons at the end of a table row. */
export function RowActions({ actions }: { actions: RowAction[] }) {
  return (
    <div className="row-actions">
      {actions.filter((action) => !action.hidden).map((action) => (
        <button
          key={action.label}
          type="button"
          className={`row-actions__btn${action.danger ? ' row-actions__btn--danger' : ''}`}
          title={action.label}
          aria-label={action.label}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.icon}
        </button>
      ))}
    </div>
  );
}
