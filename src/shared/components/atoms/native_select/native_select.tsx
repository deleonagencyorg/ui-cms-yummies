import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import './native_select.css';

interface NativeSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: ReactNode;
  error?: string;
  hint?: string;
  size?: 'sm' | 'md';
}

/**
 * The browser's own select, styled. Use it in forms: `required` blocks the
 * submit, which the custom Select and SmartSelect cannot do.
 */
export function NativeSelect({
  label,
  error,
  hint,
  size = 'md',
  className = '',
  id,
  children,
  ...rest
}: NativeSelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const noteId = `${selectId}-note`;
  const note = error ?? hint;

  return (
    <div className={['native-select', `native-select--${size}`, error && 'native-select--error', className].filter(Boolean).join(' ')}>
      {label && <label className="native-select__label" htmlFor={selectId}>{label}</label>}
      <span className="native-select__wrapper">
        <select
          id={selectId}
          className="native-select__field"
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          {...rest}
        >
          {children}
        </select>
      </span>
      {note && (
        <p id={noteId} className={error ? 'native-select__error' : 'native-select__hint'} role={error ? 'alert' : undefined}>
          {note}
        </p>
      )}
    </div>
  );
}

export type { NativeSelectProps };
