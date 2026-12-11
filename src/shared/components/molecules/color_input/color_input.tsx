import { useId } from 'react';
import { Button } from '@/shared/components/atoms/button';
import { CloseIcon } from '@/shared/components/atoms/icons';
import { Input } from '@/shared/components/atoms/input';
import './color_input.css';

interface ColorInputProps {
  label?: string;
  /** Hex color, or an empty string for none. */
  value: string;
  onChange: (value: string) => void;
  /** Shown in the swatch while there is no color. */
  fallback?: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  /** Adds a button that empties the value. */
  clearLabel?: string;
}

const HEX_PATTERN = '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$';

/** The browser's swatch only takes six digits. */
function toSwatch(value: string, fallback: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : fallback;
}

export function ColorInput({
  label,
  value,
  onChange,
  fallback = '#ffffff',
  placeholder = '#ffffff',
  hint,
  required = false,
  clearLabel,
}: ColorInputProps) {
  const id = useId();
  return (
    <div className="color-input">
      {label && <label className="color-input__label" htmlFor={id}>{label}</label>}
      <div className="color-input__row">
        <input
          type="color"
          className="color-input__swatch"
          aria-label={label}
          value={toSwatch(value, fallback)}
          onChange={(e) => onChange(e.target.value)}
        />
        <Input
          id={id}
          className="color-input__text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          pattern={HEX_PATTERN}
          maxLength={7}
          required={required}
        />
        {clearLabel && value && (
          <Button variant="ghost" iconOnly iconLeft={<CloseIcon />} aria-label={clearLabel} title={clearLabel} onClick={() => onChange('')} />
        )}
      </div>
      {hint && <p className="color-input__hint">{hint}</p>}
    </div>
  );
}
