import { type InputHTMLAttributes, type ReactNode, useId, useCallback } from 'react';
import './input.css';

type InputSize = 'sm' | 'md' | 'lg';
type InputType = 'text' | 'integer' | 'float' | 'email' | 'url';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  hint?: string;
  size?: InputSize;
  inputType?: InputType;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const INTEGER_BLOCKED_KEYS = new Set(['e', 'E', '+', '-', '.']);
const FLOAT_BLOCKED_KEYS = new Set(['e', 'E', '+', '-']);

function stripNonDigits(value: string): string {
  return value.replace(/[^0-9]/g, '');
}

function stripInvalidFloat(value: string): string {
  let result = value.replace(/[^0-9.]/g, '');
  const parts = result.split('.');
  if (parts.length > 2) {
    result = parts[0] + '.' + parts.slice(1).join('');
  }
  return result;
}

function getInputMode(inputType: InputType): InputHTMLAttributes<HTMLInputElement>['inputMode'] {
  switch (inputType) {
    case 'integer':
      return 'numeric';
    case 'float':
      return 'decimal';
    case 'email':
      return 'email';
    case 'url':
      return 'url';
    default:
      return undefined;
  }
}

function getNativeType(inputType: InputType): string {
  switch (inputType) {
    case 'integer':
    case 'float':
      return 'text';
    case 'email':
      return 'email';
    case 'url':
      return 'url';
    default:
      return 'text';
  }
}

export function Input({
  label,
  error,
  hint,
  size = 'md',
  inputType = 'text',
  iconLeft,
  iconRight,
  className = '',
  id,
  disabled,
  onKeyDown,
  onPaste,
  onChange,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  const wrapperClasses = [
    'input',
    `input--${size}`,
    error && 'input--error',
    disabled && 'input--disabled',
    iconLeft && 'input--has-icon-left',
    iconRight && 'input--has-icon-right',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (inputType === 'integer' && INTEGER_BLOCKED_KEYS.has(e.key)) {
        e.preventDefault();
      }
      if (inputType === 'float') {
        if (FLOAT_BLOCKED_KEYS.has(e.key)) {
          e.preventDefault();
          return;
        }
        if (e.key === '.' && e.currentTarget.value.includes('.')) {
          e.preventDefault();
          return;
        }
      }
      onKeyDown?.(e);
    },
    [inputType, onKeyDown],
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      if (inputType === 'integer' || inputType === 'float') {
        const pasted = e.clipboardData.getData('text');
        const sanitized = inputType === 'integer' ? stripNonDigits(pasted) : stripInvalidFloat(pasted);
        if (pasted !== sanitized) {
          e.preventDefault();
          const input = e.currentTarget;
          const start = input.selectionStart ?? 0;
          const end = input.selectionEnd ?? 0;
          const currentValue = input.value;
          const newValue = currentValue.slice(0, start) + sanitized + currentValue.slice(end);

          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            'value',
          )?.set;
          nativeInputValueSetter?.call(input, newValue);
          input.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
      }
      onPaste?.(e);
    },
    [inputType, onPaste],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (inputType === 'integer') {
        const sanitized = stripNonDigits(e.target.value);
        if (sanitized !== e.target.value) {
          e.target.value = sanitized;
        }
      }
      if (inputType === 'float') {
        const sanitized = stripInvalidFloat(e.target.value);
        if (sanitized !== e.target.value) {
          e.target.value = sanitized;
        }
      }
      onChange?.(e);
    },
    [inputType, onChange],
  );

  const patternProp = inputType === 'integer' ? '[0-9]*' : undefined;

  return (
    <div className={wrapperClasses}>
      {label && (
        <label className="input__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className="input__wrapper">
        {iconLeft && (
          <span className="input__icon input__icon--left" aria-hidden="true">
            {iconLeft}
          </span>
        )}
        <input
          id={inputId}
          className="input__field"
          type={getNativeType(inputType)}
          inputMode={getInputMode(inputType)}
          pattern={patternProp}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onKeyDown={inputType === 'integer' || inputType === 'float' ? handleKeyDown : onKeyDown}
          onPaste={inputType === 'integer' || inputType === 'float' ? handlePaste : onPaste}
          onChange={inputType === 'integer' || inputType === 'float' ? handleChange : onChange}
          {...rest}
        />
        {iconRight && (
          <span className="input__icon input__icon--right" aria-hidden="true">
            {iconRight}
          </span>
        )}
      </div>
      {error && (
        <p className="input__error" id={errorId} role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="input__hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

export type { InputProps, InputSize, InputType };
