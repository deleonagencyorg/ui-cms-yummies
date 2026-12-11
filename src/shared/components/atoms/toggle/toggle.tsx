import { useId } from 'react';
import './toggle.css';

interface ToggleProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  /** Name of the switch when its label is drawn elsewhere. */
  ariaLabel?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function Toggle({
  checked = false,
  onChange,
  label,
  ariaLabel,
  description,
  disabled = false,
  size = 'md',
  className = '',
}: ToggleProps) {
  const generatedId = useId();

  const classes = [
    'toggle',
    `toggle--${size}`,
    checked && 'toggle--checked',
    disabled && 'toggle--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <label className={classes} htmlFor={generatedId}>
      <input
        id={generatedId}
        type="checkbox"
        className="toggle__input"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        disabled={disabled}
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
      />
      <span className="toggle__track">
        <span className="toggle__thumb" />
      </span>
      {(label || description) && (
        <span className="toggle__content">
          {label && <span className="toggle__label">{label}</span>}
          {description && <span className="toggle__description">{description}</span>}
        </span>
      )}
    </label>
  );
}
