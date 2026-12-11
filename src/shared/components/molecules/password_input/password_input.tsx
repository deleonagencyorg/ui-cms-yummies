import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/shared/components/atoms/input';
import type { InputProps } from '@/shared/components/atoms/input';
import './password_input.css';

type PasswordInputProps = Omit<InputProps, 'inputType' | 'iconRight' | 'type'>;

function EyeIcon() {
  return (
    <svg
      className="password-input__eye-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      className="password-input__eye-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export function PasswordInput({
  autoComplete = 'current-password',
  className = '',
  ...rest
}: PasswordInputProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  const toggleVisibility = useCallback(() => {
    setVisible((prev) => !prev);
  }, []);

  const toggleButton = (
    <button
      type="button"
      className="password-input__toggle"
      onClick={toggleVisibility}
      aria-label={visible ? t('passwordInput.hidePassword') : t('passwordInput.showPassword')}
      tabIndex={-1}
    >
      {visible ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  );

  return (
    <div className={`password-input ${className}`.trim()}>
      <Input
        {...rest}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        iconRight={toggleButton}
      />
    </div>
  );
}

export type { PasswordInputProps };
