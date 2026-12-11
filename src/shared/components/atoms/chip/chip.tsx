import type { ReactNode } from 'react';
import { CloseIcon } from '@/shared/components/atoms/icons';
import './chip.css';

interface ChipProps {
  children: ReactNode;
  /** Makes the chip a toggle button. */
  onClick?: () => void;
  selected?: boolean;
  /** Adds a remove button. Pass `removeLabel` with it. */
  onRemove?: () => void;
  removeLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function Chip({ children, onClick, selected = false, onRemove, removeLabel, disabled = false, className = '' }: ChipProps) {
  const classes = ['chip', selected && 'chip--selected', onClick && 'chip--clickable', className].filter(Boolean).join(' ');

  if (onClick) {
    return (
      <button type="button" className={classes} aria-pressed={selected} disabled={disabled} onClick={onClick}>
        {children}
      </button>
    );
  }
  return (
    <span className={classes}>
      {children}
      {onRemove && (
        <button type="button" className="chip__remove" aria-label={removeLabel} disabled={disabled} onClick={onRemove}>
          <CloseIcon />
        </button>
      )}
    </span>
  );
}
