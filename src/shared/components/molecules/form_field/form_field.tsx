import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import './form_field.css';

interface FormFieldProps {
  label?: string;
  /** Id of the control. Without it the label names the group of controls inside. */
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  children,
}: FormFieldProps) {
  const { t } = useTranslation();
  const generatedId = useId();
  const fieldId = htmlFor || generatedId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  const wrapperClasses = [
    'form-field',
    error && 'form-field--error',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClasses} data-describedby={describedBy}>
      {label && (
        <label className="form-field__label" id={`${fieldId}-label`} htmlFor={htmlFor}>
          {label}
          {required && (
            <span className="form-field__required" aria-label={t('formField.required')}>
              *
            </span>
          )}
        </label>
      )}
      <div
        className="form-field__control"
        role={htmlFor ? undefined : 'group'}
        aria-labelledby={!htmlFor && label ? `${fieldId}-label` : undefined}
      >
        {children}
      </div>
      {error && (
        <p className="form-field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="form-field__hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}

export type { FormFieldProps };
