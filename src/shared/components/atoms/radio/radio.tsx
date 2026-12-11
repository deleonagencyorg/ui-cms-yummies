import type { InputHTMLAttributes, ReactNode } from 'react';
import './radio.css';

interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: ReactNode;
}

export function Radio({ label, description, className = '', ...rest }: RadioProps) {
  return (
    <label className={['radio', className].filter(Boolean).join(' ')}>
      <span className="radio__control">
        <input type="radio" {...rest} />
        <span className="radio__mark" aria-hidden="true" />
      </span>
      {(label || description) && (
        <span className="radio__text">
          {label}
          {description && <span className="radio__description">{description}</span>}
        </span>
      )}
    </label>
  );
}
