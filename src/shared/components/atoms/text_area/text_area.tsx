import { type TextareaHTMLAttributes, useId } from 'react';
import './text_area.css';

type TextAreaSize = 'sm' | 'md' | 'lg';
type TextAreaResize = 'none' | 'vertical' | 'both';

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  label?: string;
  error?: string;
  hint?: string;
  size?: TextAreaSize;
  resize?: TextAreaResize;
}

export function TextArea({
  label,
  error,
  hint,
  size = 'md',
  resize = 'vertical',
  className = '',
  id,
  disabled,
  maxLength,
  value,
  defaultValue,
  ...rest
}: TextAreaProps) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  const wrapperClasses = [
    'text-area',
    `text-area--${size}`,
    error && 'text-area--error',
    disabled && 'text-area--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const currentLength = value !== undefined
    ? String(value).length
    : typeof defaultValue === 'string'
      ? defaultValue.length
      : undefined;

  return (
    <div className={wrapperClasses}>
      {label && (
        <label className="text-area__label" htmlFor={textareaId}>
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`text-area__field text-area__field--resize-${resize}`}
        disabled={disabled}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      <div className="text-area__footer">
        <div className="text-area__messages">
          {error && (
            <p className="text-area__error" id={errorId} role="alert">
              {error}
            </p>
          )}
          {hint && !error && (
            <p className="text-area__hint" id={hintId}>
              {hint}
            </p>
          )}
        </div>
        {maxLength !== undefined && currentLength !== undefined && (
          <span className="text-area__counter" aria-live="polite">
            {currentLength} / {maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

export type { TextAreaProps, TextAreaSize, TextAreaResize };
