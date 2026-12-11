import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import './checkbox.css';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Some, but not all, of the items it stands for are selected. */
  indeterminate?: boolean;
}

export function Checkbox({ label, description, indeterminate = false, className = '', ...rest }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);

  // `indeterminate` exists only as a DOM property.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className={['checkbox', className].filter(Boolean).join(' ')}>
      <span className="checkbox__control">
        <input ref={ref} type="checkbox" {...rest} />
        <span className="checkbox__mark" aria-hidden="true">
          <svg viewBox="0 0 14 14">
            <path d={indeterminate ? 'M3 7 H11' : 'M2.5 7.5 L6 11 L11.5 3.5'} />
          </svg>
        </span>
      </span>
      {(label || description) && (
        <span className="checkbox__text">
          {label}
          {description && <span className="checkbox__description">{description}</span>}
        </span>
      )}
    </label>
  );
}
