import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import './button.css';

type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'accent' | 'outlined' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Square button for a lone icon. Pass `aria-label`. */
  iconOnly?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  iconOnly = false,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const { t } = useTranslation();
  const isDisabled = disabled || loading;

  const classes = [
    'btn',
    `btn--${variant}`,
    `btn--${size}`,
    iconOnly && 'btn--icon',
    loading && 'btn--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      className={classes}
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={loading}
      {...rest}
    >
      {loading && (
        <span className="btn__spinner" aria-hidden="true" role="presentation" />
      )}
      {!loading && iconLeft && (
        <span className="btn__icon btn__icon--left" aria-hidden="true">{iconLeft}</span>
      )}
      {children && <span className="btn__label">{children}</span>}
      {!loading && iconRight && (
        <span className="btn__icon btn__icon--right" aria-hidden="true">{iconRight}</span>
      )}
      {loading && <span className="sr-only">{t('button.loading')}</span>}
    </button>
  );
}
